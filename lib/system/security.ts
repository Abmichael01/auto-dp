
import { System } from './core';

export class SecurityManager {
    static async harden() {
        const logs: string[] = [];
        const log = (msg: string) => logs.push(msg);

        log("Hardening VPS security...");

        // 1. Configure Firewall (UFW)
        await System.runRoot("ufw allow 22/tcp"); // SSH
        await System.runRoot("ufw allow 80/tcp"); // HTTP
        await System.runRoot("ufw allow 443/tcp"); // HTTPS
        const adminPort = process.env.PORT || 3000;
        await System.runRoot(`ufw allow ${adminPort}/tcp`); // Auto-DP Admin

        const ufwRes = await System.runRoot("ufw --force enable");
        if (ufwRes.success) log("UFW enabled and configured.");
        else log(`UFW Error: ${ufwRes.stderr}`);

        // 2. SSH Hardening (Optional but good)
        // We could disable root login or password auth, but that's risky for an automated tool
        // unless we are sure the user has keys.
        // For now, let's stick to UFW.

        return { success: true, logs: logs.join("\n") };
    }
}
