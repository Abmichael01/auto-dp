
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { System } from './core';

export class AppManager {
    static APPS_DIR = '/srv';

    static async clone(repoUrl: string, appName: string, subdirectory?: string) {
        await fs.mkdir(this.APPS_DIR, { recursive: true });
        const appPath = path.join(this.APPS_DIR, appName);
        try {
            await fs.access(appPath);
            return { success: false, error: 'App already exists', stdout: '', stderr: 'App already exists' };
        } catch { }

        // If subdirectory specified, use sparse-checkout
        if (subdirectory) {
            // Create temp directory for clone
            const result = await System.run(`git clone --filter=blob:none --sparse ${repoUrl} ${appName}`, this.APPS_DIR);
            if (!result.success) return result;

            // Configure sparse checkout
            const sparseCheckout = await System.run(`git sparse-checkout set ${subdirectory}`, appPath);
            if (!sparseCheckout.success) return sparseCheckout;

            return { success: true, stdout: `Cloned subdirectory ${subdirectory}`, stderr: '' };
        }

        // Normal full clone
        return await System.run(`git clone ${repoUrl} ${appName}`, this.APPS_DIR);
    }

    static async pull(appName: string) {
        const appPath = path.join(this.APPS_DIR, appName);
        return await System.run('git pull', appPath);
    }

    static async fetch(appName: string) {
        const appPath = path.join(this.APPS_DIR, appName);
        return await System.run('git fetch origin', appPath);
    }

    static async checkout(appName: string, commit: string) {
        const appPath = path.join(this.APPS_DIR, appName);
        return await System.run(`git reset --hard ${commit}`, appPath);
    }

    static async install(appName: string, preset: string = 'other', onLog?: (log: string) => void) {
        const appPath = path.join(this.APPS_DIR, appName);

        const { readJSON } = await import('../storage');
        const config = await readJSON<Record<string, string>>('config.json');
        const user = config?.PLATFORM_USER || 'deployer';
        const homeDir = user === 'root' ? '/root' : `/home/${user}`;

        if (preset === 'django') {
            try {
                await fs.access(path.join(appPath, 'pyproject.toml'));
                const env = { POETRY_VIRTUALENVS_IN_PROJECT: 'true' };
                const poetryPath = `${homeDir}/.local/bin/poetry`;
                const installRes = await System.run(`${poetryPath} install --no-root`, appPath, env, onLog, 1200000);

                if (!installRes.success && installRes.stderr.includes('pyproject.toml changed significantly')) {
                    await System.run(`${poetryPath} lock`, appPath, {}, onLog, 1200000);
                    return await System.run(`${poetryPath} install --no-root`, appPath, env, onLog, 1200000);
                }
                return installRes;
            } catch {
                await System.run(`python3 -m venv venv`, appPath, {}, onLog, 1200000);
                return await System.run(`./venv/bin/pip install -r requirements.txt`, appPath, {}, onLog, 1200000);
            }
        }
        return await System.run('pnpm install', appPath, {}, onLog, 1200000);
    }

    static async build(appName: string, preset: string = 'other', onLog?: (log: string) => void) {
        const appPath = path.join(this.APPS_DIR, appName);
        const buildEnv = { NODE_ENV: 'production' };

        const { readJSON } = await import('../storage');
        const config = await readJSON<Record<string, string>>('config.json');
        const user = config?.PLATFORM_USER || 'deployer';

        if (preset === 'nextjs') {
            if (os.userInfo().username === user) {
                await System.run(`sudo chown -R ${user}:${user} ${appPath}`, undefined, {}, onLog);
            }
            return await System.run('pnpm build', appPath, buildEnv, onLog, 1200000);
        }

        if (preset === 'django') {
            let usePoetry = false;
            try { await fs.access(path.join(appPath, 'pyproject.toml')); usePoetry = true; } catch { }

            const homeDir = user === 'root' ? '/root' : `/home/${user}`;
            const python = usePoetry ? `${homeDir}/.local/bin/poetry run python` : './venv/bin/python';

            const collectRes = await System.run(`${python} manage.py collectstatic --noinput`, appPath, {}, onLog);
            if (!collectRes.success) return collectRes;
            return await System.run(`${python} manage.py migrate`, appPath, {}, onLog);
        }

        if (preset === 'vite' || preset === 'react') {
            return await System.run('pnpm build', appPath, buildEnv, onLog, 1200000);
        }

        return { success: true, stdout: 'Build not required', stderr: '' };
    }

    static async start(appName: string, port: number, startCommand?: string, preset: string = 'other', onLog?: (log: string) => void) {
        const appPath = path.join(this.APPS_DIR, appName);
        let cmd = startCommand;

        const { readJSON } = await import('../storage');
        const config = await readJSON<Record<string, string>>('config.json');
        const user = config?.PLATFORM_USER || 'deployer';
        const homeDir = user === 'root' ? '/root' : `/home/${user}`;

        if (!cmd) {
            if (preset === 'nextjs') cmd = `pnpm start`;
            else if (preset === 'django') {
                let usePoetry = false;
                try { await fs.access(path.join(appPath, 'pyproject.toml')); usePoetry = true; } catch { }
                const files = await fs.readdir(appPath);
                let projectName = 'myproject';
                for (const file of files) {
                    if (await fs.access(path.join(appPath, file, 'settings.py')).then(() => true).catch(() => false)) {
                        projectName = file; break;
                    }
                }
                const python = usePoetry ? `${homeDir}/.local/bin/poetry run` : './venv/bin';
                cmd = `${python} gunicorn ${projectName}.wsgi:application --bind 0.0.0.0:${port}`;
            }
            else if (preset === 'vite' || preset === 'react') {
                // Use vite preview for production serving of static assets
                cmd = `pnpm preview --port ${port} --host`;
            }
        }
        if ((preset === 'nextjs' || preset === 'vite' || preset === 'react') && !cmd) cmd = `pnpm start`;

        // Create systemd service file
        const serviceContent = `[Unit]
Description=${appName} Application
After=network.target

[Service]
Type=simple
User=${user}
Group=${user}
WorkingDirectory=${appPath}
Environment=NODE_ENV=production
Environment=PORT=${port}
ExecStart=/bin/bash -c '${cmd}'
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target`;

        // Write service file using echo and tee
        const escapedContent = serviceContent.replace(/'/g, "'\"'\"'");
        await System.runRoot(`echo '${escapedContent}' | tee /etc/systemd/system/${appName}.service > /dev/null`);

        // Reload systemd and start service
        await System.runRoot('systemctl daemon-reload');
        await System.runRoot(`systemctl enable ${appName}`);
        return await System.runRoot(`systemctl restart ${appName}`);
    }

    static async restart(appName: string) {
        return await System.runRoot(`systemctl restart ${appName}`);
    }

    static async stop(appName: string) {
        return await System.runRoot(`systemctl stop ${appName}`);
    }

    static async delete(appName: string) {
        try {
            await System.runRoot(`systemctl stop ${appName}`);
            await System.runRoot(`systemctl disable ${appName}`);
            await System.runRoot(`rm -f /etc/systemd/system/${appName}.service`);
            await System.runRoot('systemctl daemon-reload');
        } catch (e) { }
        await System.runRoot(`rm -rf /srv/${appName}`);
        return { success: true, stdout: 'Deleted', stderr: '' };
    }

    static async writeEnv(appName: string, envVars: { key: string, value: string }[]) {
        const appPath = path.join(this.APPS_DIR, appName);
        const content = envVars.map(v => `${v.key}=${v.value}`).join('\n');
        await fs.writeFile(path.join(appPath, '.env'), content);
        return { success: true };
    }

    static async getLogs(appName: string) {
        // -u (service) OR -t (syslog tag)
        return await System.run(`journalctl -u ${appName} + -t nginx_${appName} -n 100 --no-pager`);
    }

    static async getMetrics(appName: string) {
        try {
            const statusRes = await System.run(`systemctl status ${appName} --no-pager`);
            const isActive = statusRes.stdout.includes('active (running)');

            // Get memory usage
            const memRes = await System.run(`systemctl show ${appName} --property=MemoryCurrent`);
            const memory = parseInt(memRes.stdout.split('=')[1]) || 0;

            // Get CPU usage (approximation)
            const cpuRes = await System.run(`systemctl show ${appName} --property=CPUUsageNSec`);
            const cpu = parseInt(cpuRes.stdout.split('=')[1]) || 0;

            // Get uptime
            const timeRes = await System.run(`systemctl show ${appName} --property=ActiveEnterTimestamp`);
            const timeStr = timeRes.stdout.split('=')[1]?.trim();
            const uptime = timeStr ? Date.now() - new Date(timeStr).getTime() : 0;

            return {
                cpu: cpu > 0 ? Math.min((cpu / 1000000000) % 100, 100) : 0,
                memory,
                uptime: isActive ? (uptime > 0 ? uptime : 0) : 0,
                status: isActive ? 'online' : 'stopped'
            };
        } catch {
            return null;
        }
    }

    static async getGitInfo(appName: string) {
        const appPath = path.join(this.APPS_DIR, appName);
        try {
            const branchRes = await System.run('git branch --show-current', appPath);
            const commitRes = await System.run('git log -1 --format="%h|%s"', appPath);
            const [hash, ...msgParts] = commitRes.stdout.trim().split('|');
            return {
                branch: branchRes.stdout.trim(),
                commit: hash,
                message: msgParts.join('|')
            };
        } catch { return { branch: 'unknown', commit: 'unknown', message: '' }; }
    }
}
