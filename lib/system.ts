import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const execAsync = promisify(exec);

export class System {
  static async run(command: string, cwd?: string) {
    try {
      const { stdout, stderr } = await execAsync(command, { cwd });
      return { success: true, stdout, stderr };
    } catch (error: any) {
      return { success: false, stdout: '', stderr: error.message };
    }
  }

  static async runWithInput(command: string, input: string, cwd?: string) {
    const childProcess = require('child_process');
    return new Promise<{ success: boolean, stdout: string, stderr: string }>((resolve) => {
        const child = childProcess.exec(command, { cwd }, (error: any, stdout: string, stderr: string) => {
             resolve({ success: !error, stdout, stderr: error ? error.message : stderr });
        });
        if (input) {
            child.stdin.write(input);
            child.stdin.end();
        }
    });
  }
}

export class AppManager {
  static APPS_DIR = '/srv';

  static async clone(repoUrl: string, appName: string) {
    // Ensure apps directory exists (should be done by install.sh)
    await fs.mkdir(this.APPS_DIR, { recursive: true });
    
    // Check if app already exists
    const appPath = path.join(this.APPS_DIR, appName);
    try {
        await fs.access(appPath);
        return { success: false, error: 'App already exists', stdout: '', stderr: 'App already exists' };
    } catch {
        // Proceed
    }

    // Git Clone
    return await System.run(`git clone ${repoUrl} ${appName}`, this.APPS_DIR);
  }

  static async pull(appName: string) {
    const appPath = path.join(this.APPS_DIR, appName);
    return await System.run('git pull', appPath);
  }

  static async install(appName: string, preset: string = 'other') {
    const appPath = path.join(this.APPS_DIR, appName);
    
    if (preset === 'django') {
        // Python Venv Setup
        // Check if venv exists
        try {
            await fs.access(path.join(appPath, 'venv'));
        } catch {
             await System.run(`python3 -m venv venv`, appPath);
        }
        // Use venv's pip directly to avoid activation issues in non-interactive shells
        return await System.run(`./venv/bin/pip install -r requirements.txt`, appPath);
    }

    if (preset === 'nextjs') {
         // Next.js - force pnpm and build
        return await System.run('pnpm install && pnpm build', appPath);
    }
    
    // Default Detection Logic for 'other'
    try {
        await fs.access(path.join(appPath, 'pnpm-lock.yaml'));
        return await System.run('pnpm install', appPath);
    } catch {}
    
    try {
        await fs.access(path.join(appPath, 'yarn.lock'));
        return await System.run('yarn install', appPath);
    } catch {}
    
    // Default to npm
    return await System.run('npm install', appPath);
  }
  
  static async start(appName: string, port: number, startCommand?: string, preset: string = 'other') {
     const appPath = path.join(this.APPS_DIR, appName);
     
     let cmd = startCommand;

     if (!cmd) {
         if (preset === 'nextjs') {
             cmd = `pnpm start -- -p ${port}`;
         } else if (preset === 'django') {
             // Try to find a wsgi.py to guess the project name for gunicorn
             // This is a naive guess, usually project_name/wsgi.py
             const { stdout } = await System.run(`find . -name "wsgi.py"`, appPath);
             const wsgiFile = stdout.trim().split('\n')[0]; 
             if (wsgiFile) {
                 // wsgiFile is like "./mysite/wsgi.py", we need "mysite.wsgi:application"
                 // but typically with django root is where manage.py is.
                 // safe bet: ./venv/bin/gunicorn --bind 0.0.0.0:PORT project.wsgi:application
                 // simpler: let's use the folder name containing wsgi.py as the module
                 const parts = wsgiFile.split('/'); // ['.', 'mysite', 'wsgi.py']
                 const module = parts[parts.length - 2]; 
                 cmd = `./venv/bin/gunicorn --bind 0.0.0.0:${port} ${module}.wsgi:application`;
             } else {
                 cmd = `./venv/bin/python3 manage.py runserver 0.0.0.0:${port}`;
             }
         } else {
             cmd = 'npm start';
             // For generic npm start, we often can't inject port easily unless it respects PORT env which pm2 sets
         }
     }
     
     // Use pm2 to start
     return await System.run(`pm2 start "${cmd}" --name ${appName} --cwd ${appPath}`, appPath);
  }

  static async stop(appName: string) {
      return await System.run(`pm2 stop ${appName}`);
  }
  
  static async delete(appName: string) {
      await System.run(`pm2 delete ${appName}`);
      return await System.run(`rm -rf ${appName}`, this.APPS_DIR);
  }
  
  static async getLogs(appName: string) {
      return await System.run(`pm2 logs ${appName} --lines 50 --nostream`);
  }

  static async getMetrics(appName: string) {
      // Use pm2 jlist to get raw JSON
      const { stdout } = await System.run('pm2 jlist');
      try {
          const processes = JSON.parse(stdout);
          const app = processes.find((p: any) => p.name === appName);
          if (!app) return null;
          return {
              cpu: app.monit.cpu,
              memory: app.monit.memory, // in bytes
              uptime: app.pm2_env.pm_uptime,
              status: app.pm2_env.status
          };
      } catch {
          return null;
      }
  }

  static async authenticateGitHub(token: string) {
      // echo token | gh auth login --with-token
      return await System.runWithInput('gh auth login --with-token', token);
  }
}

export class NginxManager {
    static TEMPLATE = `
server {
    listen 80;
    server_name {{DOMAIN}};

    location / {
        proxy_pass http://127.0.0.1:{{PORT}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
`;

    static async createConfig(appName: string, domain: string, port: number) {
        const config = this.TEMPLATE
            .replace('{{DOMAIN}}', domain)
            .replace('{{PORT}}', port.toString());
            
        // Use a temporary location first if we don't have permission to write directly to /etc/nginx
        // But our user 'stefan' has sudo tee permissions for sites-available
        
        const tempFile = `/tmp/${appName}.nginx`;
        await fs.writeFile(tempFile, config);
        
        // Move to sites-available
        await System.run(`sudo tee /etc/nginx/sites-available/${appName} < ${tempFile}`);
        
        // Link
        await System.run(`sudo ln -s /etc/nginx/sites-available/${appName} /etc/nginx/sites-enabled/`);
        
        return await this.reload();
    }
    
    static async reload() {
        return await System.run('sudo service nginx reload');
    }
}
