
import { prisma } from '@/lib/db';
import { AppManager, NginxManager, GitManager, SslManager } from '@/lib/system';
import { LogStream } from './log-stream';
import { broadcastToAll } from './websocket';

export async function runBuildProcess(deploymentId: string, projectId: string, appName: string, preset: string, port: number, options: { isFirstRun?: boolean, repoUrl?: string, webhookConfig?: { url: string, secret: string }, targetCommit?: string, isRollback?: boolean } = {}) {
    // Helper to append logs to file (not DB)
    const appendLog = async (newLogs: string) => {
        await LogStream.appendLog(deploymentId, newLogs);
    };

    const notifyUpdate = async () => {
        const project = await prisma.project.findUnique({
            where: { id: projectId }
        });
        if (project) {
            broadcastToAll({
                type: 'project_update',
                data: project
            });
        }
    };

    const notifyDeploymentUpdate = async (status: string) => {
        broadcastToAll({
            type: 'deployment_update',
            deploymentId,
            status
        });
    };

    try {
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) throw new Error("Project not found");

        // Initial broadcast
        await notifyUpdate();
        await notifyDeploymentUpdate('building');

        if (options.isFirstRun && options.repoUrl) {
            // Clone
            const subdirMsg = project.subdirectory ? ` (subdirectory: ${project.subdirectory})` : '';
            await appendLog(`Cloning repository from ${options.repoUrl}${subdirMsg}...\n`);
            const cloneRes = await AppManager.clone(options.repoUrl, appName, project.subdirectory || undefined);
            await appendLog(`[GIT] ${cloneRes.stdout}\n${cloneRes.stderr}\n`);
            if (!cloneRes.success) throw new Error(`Clone failed: ${cloneRes.stderr || (cloneRes as any).error}`);
        } else {
            // Update Code
            if (options.targetCommit) {
                await appendLog(`Fetching updates and checking out commit ${options.targetCommit}...\n`);
                await AppManager.fetch(appName);
                const checkoutRes = await AppManager.checkout(appName, options.targetCommit);
                await appendLog(`[GIT] ${checkoutRes.stdout}\n${checkoutRes.stderr}\n`);
                if (!checkoutRes.success) throw new Error(`Checkout failed: ${checkoutRes.stderr}`);
            } else {
                await appendLog("Pulling latest changes...\n");
                const pullRes = await AppManager.pull(appName);
                await appendLog(`[GIT] ${pullRes.stdout}\n${pullRes.stderr}\n`);
                if (!pullRes.success) throw new Error(`Pull failed: ${pullRes.stderr}`);
            }
        }

        // Capture Commit Info
        const gitInfo = await AppManager.getGitInfo(appName);
        if (gitInfo.commit && gitInfo.commit !== 'unknown') {
            await prisma.deployment.update({
                where: { id: deploymentId },
                data: {
                    commit: gitInfo.commit,
                    commitMessage: gitInfo.message
                }
            });
            await appendLog(`[GIT] Current Commit: ${gitInfo.commit} - ${gitInfo.message}\n`);
        }

        // Stop
        await appendLog("Stopping process...\n");
        await AppManager.stop(appName);

        // Write .env file
        await appendLog(`Writing .env file to /srv/${appName}...\n`);
        const envVars = project?.envVars || [];
        await AppManager.writeEnv(appName, envVars);

        // Install & Build
        await appendLog(`Installing dependencies in /srv/${appName}...\n`);
        const installRes = await AppManager.install(appName, preset, appendLog);
        await appendLog(`[INSTALL] ${installRes.stdout}\n${installRes.stderr}\n`);
        if (!installRes.success) throw new Error(`Install failed: ${installRes.stderr}`);

        // Build
        await appendLog(`Building app in /srv/${appName}...\n`);
        const buildRes = await AppManager.build(appName, preset, appendLog);
        await appendLog(`[BUILD] ${buildRes.stdout}\n${buildRes.stderr}\n`);
        if (!buildRes.success) throw new Error(`Build failed: ${buildRes.stderr}`);

        // Start
        await appendLog("Starting application...\n");
        const startRes = await AppManager.start(appName, port, undefined, preset, appendLog);
        await appendLog(`[START] ${startRes.stdout}\n${startRes.stderr}\n`);
        if (!startRes.success) throw new Error(`Start failed: ${startRes.stderr}`);

        // Update Nginx & SSL
        if (project.domain) {
            const nginxConfigExists = await NginxManager.get(appName);

            if (!nginxConfigExists || options.isFirstRun) {
                await appendLog(`[CONFIG] Creating/Updating Nginx configuration for ${project.domain} on port ${port}...\n`);
                try {
                    await NginxManager.createConfig(appName, project.domain, port, preset);
                    await appendLog("[CONFIG] Nginx configuration updated and reloaded.\n");
                } catch (nginxErr: any) {
                    await appendLog(`WARNING: Failed to update Nginx config: ${nginxErr.message}\n`);
                }
            } else {
                await appendLog(`[CONFIG] Redeploy detected: Preserving existing Nginx configuration for ${project.domain}.\n`);
            }

            // Always ensure access logs are configured (non-destructive injection)
            try {
                const logResult = await NginxManager.injectAccessLog(appName);
                if (logResult.success && logResult.message === "Access log injected") {
                    await appendLog(`[CONFIG] Access logging enabled for ${project.domain}.\n`);
                }
            } catch (logErr: any) {
                await appendLog(`WARNING: Could not configure access logs: ${logErr.message}\n`);
            }

            try {
                // SSL Handling
                const sslSetting = await prisma.globalSetting.findFirst({ where: { key: 'SSL_EMAIL' } });
                const sslEmail = sslSetting?.value;

                if (sslEmail) {
                    await appendLog(`[SSL] Checking DNS resolution for ${project.domain}...\n`);
                    const dns = await SslManager.checkDns(project.domain);
                    if (dns.matches) {
                        // Explicitly reload Nginx to ensure it's serving the current config for Certbot
                        await appendLog("[SSL] DNS matches. Reloading Nginx to sync with Certbot...\n");
                        await NginxManager.reload();

                        // Get fresh config content to check SSL status
                        const currentNginxConfig = await NginxManager.get(appName) || "";
                        const isSslAlreadyActive = currentNginxConfig.includes('listen 443');
                        const forceRegen = !isSslAlreadyActive;

                        await appendLog(`[SSL] ${forceRegen ? 'Initial setup: Force-enabling' : 'Redeploy: Ensuring'} SSL for ${project.domain}...\n`);
                        await SslManager.enableSsl(project.domain, sslEmail, forceRegen);
                        await appendLog("[SSL] SSL configuration successfully ensured.\n");

                        // Final reload to pick up SSL directives
                        await appendLog("[SSL] Final Nginx reload to activate certificates...\n");
                        await NginxManager.reload();
                    } else {
                        await appendLog(`DNS check failed for ${project.domain}, skipping SSL check.\n`);
                    }
                } else {
                    await appendLog(`[SSL] Start Skipped: No SSL_EMAIL found in Global Settings. Please configure it in Settings -> Platform Configuration to enable SSL.\n`);
                }
            } catch (sslErr: any) {
                await appendLog(`WARNING: SSL check failed: ${sslErr.message}\n`);
            }
        }

        await appendLog("Deployment successful!\n");

        await prisma.deployment.update({
            where: { id: deploymentId },
            data: { status: 'success' }
        });
        await notifyDeploymentUpdate('success');

        // Trigger screenshot capture in background
        if (project.domain) {
            import('@/lib/screenshot').then(m => m.captureScreenshot(projectId, deploymentId, project.domain!)).catch(console.error);
        }


        if (options.webhookConfig && options.repoUrl) {
            await appendLog("Configuring webhook...\n");
            const webhookRes = await GitManager.createWebhook(options.repoUrl, options.webhookConfig.url, options.webhookConfig.secret);
            await appendLog((webhookRes.logs || "") + (webhookRes.success ? "Webhook configured.\n" : "") + (webhookRes.error ? `Webhook Error: ${webhookRes.error}\n` : ""));
        }

        await prisma.project.update({ where: { id: projectId }, data: { status: 'running' } });
        await notifyUpdate();

        // Send Email Notification
        try {
            const { EmailService } = await import('@/lib/email');
            const settings = await prisma.globalSetting.findFirst({ where: { key: 'SSL_EMAIL' } });
            if (settings?.value) {
                const appUrl = project.domain ? `https://${project.domain}` : `http://${process.env.NEXT_PUBLIC_APP_URL || 'localhost'}:${port}`;
                const emailSent = await EmailService.sendDeploymentSuccess(appName, deploymentId, appUrl, settings.value);
                if (emailSent) {
                    await appendLog("Notification email sent.\n");
                } else {
                    await appendLog("WARNING: Failed to send notification email. Please check your SMTP settings in Platform Settings.\n");
                }
            }
        } catch (e) {
            console.error("Failed to send email:", e);
        }

    } catch (error: any) {
        console.error(`Background Build Error for ${appName}:`, error);
        await appendLog(`\nERROR: ${error.message}\n`);

        await prisma.deployment.update({
            where: { id: deploymentId },
            data: { status: 'failed' }
        });
        await notifyDeploymentUpdate('failed');
        await prisma.project.update({ where: { id: projectId }, data: { status: 'error' } });
        await notifyUpdate();

        // Send Failure Email
        try {
            const { EmailService } = await import('@/lib/email');
            const settings = await prisma.globalSetting.findFirst({ where: { key: 'SSL_EMAIL' } });
            if (settings?.value) {
                const emailSent = await EmailService.sendDeploymentFailure(appName, deploymentId, error.message, settings.value);
                if (emailSent) {
                    await appendLog("Failure notification email sent.\n");
                }
            }
        } catch (emailErr) {
            console.error("Failed to send failure email:", emailErr);
        }

        // Auto-Rollback Logic
        if (!options.isRollback) {
            try {
                const lastSuccess = await prisma.deployment.findFirst({
                    where: { projectId, status: 'success' },
                    orderBy: { createdAt: 'desc' }
                });

                if (lastSuccess && lastSuccess.commit) {
                    await appendLog(`\n[ROLLBACK] Deployment failed. Initiating auto-rollback to last stable commit: ${lastSuccess.commit}\n`);

                    const rollbackDeployment = await prisma.deployment.create({
                        data: {
                            projectId,
                            status: 'building',
                            logs: `[AUTO-ROLLBACK] Logic triggered by failure of deployment ${deploymentId}.\nReverting to commit ${lastSuccess.commit}...\n`,
                            trigger: 'rollback-auto',
                            commit: lastSuccess.commit
                        }
                    });

                    // Trigger rollback deployment (fire and forget)
                    runBuildProcess(rollbackDeployment.id, projectId, appName, preset, port, {
                        targetCommit: lastSuccess.commit,
                        isRollback: true
                    }).catch(console.error);
                } else {
                    await appendLog(`\n[ROLLBACK] No previous successful deployment found to roll back to.\n`);
                }
            } catch (rollbackErr) {
                console.error("Auto-rollback failed:", rollbackErr);
                await appendLog(`\n[ROLLBACK] Failed to initiate auto-rollback: ${rollbackErr}\n`);
            }
        }
    }
}
