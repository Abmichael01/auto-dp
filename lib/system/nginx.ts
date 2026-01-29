
import fs from 'fs/promises';
import { System } from './core';

export class NginxManager {
    static TEMPLATE = `
server {
    listen 80;
    server_name {{DOMAIN}};

    access_log syslog:server=unix:/dev/log,tag=nginx_{{APP_NAME}} combined;
    error_log syslog:server=unix:/dev/log,tag=nginx_{{APP_NAME}} error;

    location / {
        proxy_pass http://127.0.0.1:{{PORT}};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /auto-dp-admin {
        proxy_pass http://127.0.0.1:${process.env.PORT || 3000}/auto-dp-admin;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
`;

    static async createConfig(appName: string, domain: string, port: number, preset: string = 'other') {
        // If domain contains '/', it's a mounted path (e.g. example.com/api)
        // We do NOT create a separate config file for it.
        if (domain.includes('/')) return { success: true, message: "Mounted app, skipping main config generation." };

        let config = this.TEMPLATE.replace(/{{DOMAIN}}/g, domain)
            .replace(/{{PORT}}/g, port.toString())
            .replace(/{{APP_NAME}}/g, appName);
        if (preset === 'django') {
            const staticBlock = `
    location /static/ { alias /srv/${appName}/staticfiles/; expires 30d; access_log off; }
    location /media/ { alias /srv/${appName}/media/; expires 30d; access_log off; }
`;
            config = config.replace(/\}\s*$/, `${staticBlock}\n}`);
        }
        const nginxDir = '/srv/nginx';
        await fs.mkdir(nginxDir, { recursive: true });
        const configFile = `${nginxDir}/${appName}`;
        await fs.writeFile(configFile, config);

        await System.runRoot(`rm -f /etc/nginx/sites-available/${appName}`);
        await System.runRoot(`ln -s ${configFile} /etc/nginx/sites-available/${appName}`);
        await System.runRoot(`ln -sf /etc/nginx/sites-available/${appName} /etc/nginx/sites-enabled/`);
        return await this.reload();
    }

    static async reload() { return await System.runRoot('systemctl reload nginx'); }

    static async get(appName: string) {
        try { return await fs.readFile(`/srv/nginx/${appName}`, 'utf-8'); } catch { return ""; }
    }

    static async list() {
        try { return await fs.readdir('/srv/nginx'); } catch { return []; }
    }

    static async update(appName: string, content: string) {
        const configFile = `/srv/nginx/${appName}`;
        let backup = "";
        try { backup = await fs.readFile(configFile, 'utf-8'); } catch { }

        try {
            await fs.writeFile(configFile, content);
            try { await System.runRoot('nginx -t'); } catch (e: any) {
                throw new Error(`Invalid Nginx Configuration: ${e.stderr || e.message}`);
            }
            await this.reload();
            return { success: true };
        } catch (error) {
            if (backup) { await fs.writeFile(configFile, backup); await this.reload(); }
            throw error;
        }
    }

    static async addAdminLocation(appName: string) {
        const configFile = `/srv/nginx/${appName}`;
        let content = await fs.readFile(configFile, 'utf-8');

        if (content.includes('location /auto-dp-admin')) {
            return { success: true, message: "Admin location already exists" };
        }

        const adminBlock = `
    location /auto-dp-admin {
        proxy_pass http://127.0.0.1:${process.env.PORT || 3000}/auto-dp-admin;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
`;
        content = content.replace(/\}\s*$/, `${adminBlock}\n}`);
        await fs.writeFile(configFile, content);
        return await this.reload();
    }

    static async delete(appName: string) {
        await System.runRoot(`rm -f /etc/nginx/sites-enabled/${appName}`);
        await System.runRoot(`rm -f /etc/nginx/sites-available/${appName}`);
        try { await fs.unlink(`/srv/nginx/${appName}`); } catch { }
        return await this.reload();
    }

    static async removeAdminLocation(appName: string) {
        const configFile = `/srv/nginx/${appName}`;
        let content = await fs.readFile(configFile, 'utf-8');
        const regex = /\s*location \/auto-dp-admin \{[\s\S]*?\}\s*/;

        if (!content.match(regex)) {
            return { success: true, message: "Admin location not found" };
        }

        content = content.replace(regex, '\n');
        await fs.writeFile(configFile, content);
        return await this.reload();
    }

    static async addProxyLocation(appName: string, path: string, targetPort: number) {
        const configFile = `/srv/nginx/${appName}`;
        let content = await fs.readFile(configFile, 'utf-8');

        // Normalize path (ensure leading slash)
        const safePath = path.startsWith('/') ? path : `/${path}`;

        if (content.includes(`location ${safePath} `)) {
            return { success: false, message: `Location ${safePath} already exists in ${appName}` };
        }

        const locationBlock = `
    location ${safePath} {
        proxy_pass http://127.0.0.1:${targetPort};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
`;
        // Insert before the last closing brace
        content = content.replace(/\}\s*$/, `${locationBlock}\n}`);
        await fs.writeFile(configFile, content);
        return await this.reload();
    }

    static async removeProxyLocation(appName: string, path: string) {
        const configFile = `/srv/nginx/${appName}`;
        try {
            let content = await fs.readFile(configFile, 'utf-8');
            const safePath = path.startsWith('/') ? path : `/${path}`;
            // Regex to find the specific location block
            // Note: This is simple regex, robust parsing would handle nested braces but basic Nginx blocks usually don't nest locations this way in this setup
            const regex = new RegExp(`\\s*location ${safePath} \\{[\\s\\S]*?\\}\\s*`);

            if (!content.match(regex)) return { success: true, message: "Location not found" };

            content = content.replace(regex, '\n');
            await fs.writeFile(configFile, content);
            return await this.reload();
        } catch { return { success: false, message: "Config file not found" }; }
    }

    /**
     * Inject access_log into existing Nginx config without overwriting SSL settings.
     * Called during redeployment to ensure access logs are enabled.
     */
    static async injectAccessLog(appName: string) {
        const configFile = `/srv/nginx/${appName}`;

        try {
            let content = await fs.readFile(configFile, 'utf-8');

            // Check if access_log already exists for this app's log file
            const logPath = `/var/log/nginx/apps/${appName}.access.log`;
            if (content.includes(logPath)) {
                return { success: true, message: "Access log already configured" };
            }

            // Ensure log directory exists
            await System.runRoot('mkdir -p /var/log/nginx/apps');
            await System.runRoot('chown www-data:adm /var/log/nginx/apps');
            await System.runRoot('chmod 755 /var/log/nginx/apps');

            // Find server blocks and inject access_log after server_name
            // This regex finds "server_name ...;" and adds log directives after it
            const serverNameRegex = /(server_name\s+[^;]+;)/g;

            let modified = false;
            content = content.replace(serverNameRegex, (match) => {
                // Only add if not already present in this block
                if (!modified) {
                    modified = true;
                    return `${match}\n\n    access_log ${logPath} combined;\n    error_log /var/log/nginx/apps/${appName}.error.log error;`;
                }
                return match;
            });

            if (modified) {
                await fs.writeFile(configFile, content);
                await this.reload();
                return { success: true, message: "Access log injected" };
            }

            return { success: true, message: "No changes made" };
        } catch (e: any) {
            console.error(`Failed to inject access log for ${appName}:`, e.message);
            return { success: false, error: e.message };
        }
    }
}
