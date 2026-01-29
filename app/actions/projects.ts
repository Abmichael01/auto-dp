
'use server';

import { prisma } from '@/lib/db';
import { AppManager, NginxManager, SslManager, GitManager } from '@/lib/system';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { runBuildProcess } from '@/lib/builder';
import crypto from 'crypto';
import { broadcastToAll } from '@/lib/websocket';
import { getPlatformSettings } from './settings';

async function notifyProjectUpdate(id: string) {
    const project = await prisma.project.findUnique({
        where: { id }
    });
    if (project) {
        broadcastToAll({ type: 'project_update', data: project });
    }
}

async function notifyProjectDelete(id: string) {
    broadcastToAll({ type: 'project_delete', data: { id } });
}

export async function deployApp(prevState: any, formData: FormData) {
    const name = formData.get('name') as string;
    const repoUrl = formData.get('repoUrl') as string;
    const domain = formData.get('domain') as string;
    const portInput = formData.get('port') as string;
    const subdirectory = formData.get('subdirectory') as string | null;
    const startCommand = formData.get('startCommand') as string;
    const preset = formData.get('preset') as string || 'other';

    if (!name || !repoUrl) return { success: false, message: 'Name and Repo URL are required' };
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) return { success: false, message: 'Invalid project name' };
    if (/[;&|`]/.test(repoUrl) || repoUrl.includes('$')) return { success: false, message: 'Invalid Repo URL' };

    try {
        const { generateAvailablePort } = await import('@/lib/ports');
        const port = portInput?.trim() ? parseInt(portInput) : await generateAvailablePort();

        const project = await prisma.project.create({
            data: { name, repoUrl, subdirectory: subdirectory || undefined, domain, port, preset, status: 'deploying', webhookSecret: crypto.randomUUID() }
        });

        const deployment = await prisma.deployment.create({
            data: { projectId: project.id, status: 'building', logs: `Starting initial deployment for ${name}...\n`, trigger: 'manual' }
        });

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
        const webhookConfig = { url: `${appUrl}/auto-dp-admin/api/webhooks/deploy`, secret: project.webhookSecret };

        // Async build
        runBuildProcess(deployment.id, project.id, name, preset, port, { isFirstRun: true, repoUrl, webhookConfig }).catch(console.error);

        revalidatePath('/');
        redirect(`/project/${name}/deployments/${deployment.id}`);
    } catch (error: any) {
        if (error.message === 'NEXT_REDIRECT') throw error;
        return { success: false, message: error.message };
    }
}

export async function deleteApp(id: string, name: string) {
    try {
        await AppManager.delete(name);
        await NginxManager.delete(name);
        await prisma.project.delete({ where: { id } });
        await notifyProjectDelete(id);
        revalidatePath('/');
        return { success: true };
    } catch (e: any) { return { success: false, error: e.message }; }
}

export async function stopProject(name: string) {
    await AppManager.stop(name);
    const project = await prisma.project.findFirst({ where: { name } });
    await prisma.project.updateMany({ where: { name }, data: { status: 'stopped' } });
    if (project) await notifyProjectUpdate(project.id);
    revalidatePath('/');
    revalidatePath(`/project/${name}`);
}

export async function restartProject(name: string) {
    const project = await prisma.project.findFirst({ where: { name } });
    if (!project) throw new Error("Project not found");

    // Check if process exists in PM2, if not, start it
    const status = await AppManager.getMetrics(name);
    if (status) {
        await AppManager.restart(name);
    } else {
        await AppManager.start(name, project.port, undefined, project.preset);
    }

    await prisma.project.updateMany({ where: { name }, data: { status: 'running' } });
    await notifyProjectUpdate(project.id);
    revalidatePath('/');
    revalidatePath(`/project/${name}`);
}

export async function getProjectMetrics(name: string) {
    return await AppManager.getMetrics(name);
}

export async function getProjectGitInfo(name: string) {
    return await AppManager.getGitInfo(name);
}

export async function getProjectLogs(name: string) {
    try {
        const res = await AppManager.getLogs(name);
        return res.stdout + (res.stderr ? `\nERROR:\n${res.stderr}` : '');
    } catch (e) {
        return "";
    }
}

export async function rotateWebhookSecret(name: string) {
    await prisma.project.update({
        where: { name },
        data: { webhookSecret: crypto.randomUUID() }
    });
    revalidatePath(`/project/${name}`);
}

export async function updateEnvVars(projectId: string, vars: { key: string, value: string }[]) {
    await prisma.$transaction([
        prisma.envVar.deleteMany({ where: { projectId } }),
        prisma.envVar.createMany({ data: vars.map(v => ({ key: v.key, value: v.value, projectId })) })
    ]);
    revalidatePath(`/env/${projectId}`);
    return { success: true };
}

export async function saveEnv(name: string, content: string) {
    const project = await prisma.project.findFirst({ where: { name } });
    if (!project) return { success: false, message: 'Project not found' };

    const vars = content.split('\n').filter(line => line.trim() && !line.startsWith('#')).map(line => {
        const [key, ...rest] = line.split('=');
        return { key: key.trim(), value: rest.join('=').trim(), projectId: project.id };
    });

    await prisma.$transaction([
        prisma.envVar.deleteMany({ where: { projectId: project.id } }),
        prisma.envVar.createMany({ data: vars })
    ]);

    revalidatePath(`/project/${name}`);
    return { success: true };
}

export async function redeployApp(projectId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return { success: false, message: 'Project not found' };

    const deployment = await prisma.deployment.create({
        data: {
            projectId: project.id,
            status: 'building',
            logs: `Manual redeploy triggered...\n`,
            trigger: 'redeploy'
        }
    });

    runBuildProcess(deployment.id, project.id, project.name, project.preset, project.port).catch(console.error);

    return { success: true, deploymentId: deployment.id };
}

export async function rollbackProject(projectId: string, deploymentId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return { success: false, message: 'Project not found' };

    const targetDeployment = await prisma.deployment.findUnique({ where: { id: deploymentId } });
    if (!targetDeployment) return { success: false, message: 'Deployment not found' };
    if (!targetDeployment.commit) return { success: false, message: 'Cannot rollback: No commit hash recorded for this deployment.' };

    const deployment = await prisma.deployment.create({
        data: {
            projectId: project.id,
            status: 'building',
            logs: `Manual rollback triggered to commit ${targetDeployment.commit} (from deployment ${targetDeployment.id.slice(0, 8)})...\n`,
            trigger: 'rollback-manual',
            commit: targetDeployment.commit
        }
    });

    runBuildProcess(deployment.id, project.id, project.name, project.preset, project.port, {
        targetCommit: targetDeployment.commit,
        isRollback: true
    }).catch(console.error);

    return { success: true, deploymentId: deployment.id };
}

export async function getEnv(name: string) {
    const project = await prisma.project.findFirst({
        where: { name }
    });
    if (!project) return "";
    return project.envVars?.map((v: any) => `${v.key}=${v.value}`).join('\n') || "";
}

export async function checkDomainAvailability(domain: string) {
    const project = await prisma.project.findFirst({ where: { domain } });
    if (project) return { available: false, ownerId: project.id, ownerName: project.name };
    return { available: true };
}

export async function configureDomain(projectId: string, domain: string, mountPath?: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return { success: false, message: "Project not found" };

    try {
        // Cleanup old mount if exists
        if (project.domain && project.domain.includes('/')) {
             const [oldMasterDomain, ...rest] = project.domain.split('/');
             const oldPath = rest.join('/');
             const master = await prisma.project.findFirst({ where: { domain: oldMasterDomain } });
             if (master) {
                 await NginxManager.removeProxyLocation(master.name, oldPath);
             }
        }

        if (mountPath) {
            // Mount Mode
            const master = await prisma.project.findFirst({ where: { domain } });
            if (!master) return { success: false, message: "Master domain owner not found" };
            
            await NginxManager.addProxyLocation(master.name, mountPath, project.port);
            
            // Clean paths
            const cleanPath = mountPath.startsWith('/') ? mountPath.slice(1) : mountPath;
            await prisma.project.update({ 
                where: { id: projectId }, 
                data: { domain: `${domain}/${cleanPath}` } 
            });
        } else {
            // Standalone Mode
            await prisma.project.update({ where: { id: projectId }, data: { domain } });
            if (domain) {
                await NginxManager.createConfig(project.name, domain, project.port, project.preset);
            } else {
                 // If domain is empty, remove nginx config
                 await NginxManager.delete(project.name);
            }
        }
        revalidatePath(`/project/${project.name}`);
        return { success: true };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
}
