
import { System } from './core';

export class GitManager {
    static async authenticateGitHub(token: string) {
        return await System.runWithInput('gh auth login --with-token', token);
    }

    static async createWebhook(repoUrl: string, webhookUrl: string, secret: string) {
        const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/.]+)/);
        if (!match) return { success: false, error: "Invalid GitHub URL", logs: "" };
        const repo = `${match[1]}/${match[2]}`;

        let logs = "";
        const log = (msg: string) => { logs += msg + "\n"; };

        try {
            const { stdout: hooksJson } = await System.run(`gh api repos/${repo}/hooks`);
            const hooks = JSON.parse(hooksJson);
            const targetPaths = ['/api/webhooks/deploy', '/api/webhooks'];

            for (const hook of hooks) {
                const hookUrl = hook.config?.url || '';
                if (hookUrl === webhookUrl || targetPaths.some(p => hookUrl.includes(p))) {
                    log(`Deleting existing webhook: ${hook.id}`);
                    await System.run(`gh api -X DELETE repos/${repo}/hooks/${hook.id}`);
                }
            }
        } catch (e: any) { log(`Failed to clean up: ${e.message}`); }

        log(`Creating new webhook for ${webhookUrl}...`);
        const payload = {
            name: "web", active: true, events: ["push"],
            config: { url: webhookUrl, content_type: "json", secret: secret, insecure_ssl: "0" }
        };

        const res = await System.runWithInput(`gh api repos/${repo}/hooks --input -`, JSON.stringify(payload));
        if (res.success) log("Webhook created successfully.");
        else log(`Webhook creation failed: ${res.stderr}`);

        return { ...res, logs };
    }
}
