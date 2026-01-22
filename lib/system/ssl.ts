
import { System } from './core';

export class SslManager {
    static async checkDns(domain: string): Promise<{ matches: boolean, ip: string }> {
        if (!domain) return { matches: false, ip: '' };
        try {
            const dns = require('dns').promises;
            const addresses = await dns.resolve4(domain);
            return { matches: true, ip: addresses[0] };
        } catch (e) {
            return { matches: false, ip: '' };
        }
    }

    static async enableSsl(domain: string, email: string, force: boolean = false) {
        if (force) {
            try { await System.runRoot(`/usr/bin/certbot delete --cert-name ${domain} --non-interactive`); } catch (e) { }
        }
        const cmd = `/usr/bin/certbot --nginx -d ${domain} --non-interactive --agree-tos -m ${email} --redirect`;
        return await System.runRoot(cmd);
    }
}
