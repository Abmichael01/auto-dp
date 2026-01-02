'use server';

import { prisma } from '@/lib/db';
import { AppManager, NginxManager, System } from '@/lib/system';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { runBuildProcess } from '@/lib/builder';
import crypto from 'crypto';

export async function deployApp(prevState: any, formData: FormData) {
  const name = formData.get('name') as string;
  const repoUrl = formData.get('repoUrl') as string;
  const domain = formData.get('domain') as string; // optional
  const port = parseInt(formData.get('port') as string) || 3000;
  const startCommand = formData.get('startCommand') as string;

  const preset = formData.get('preset') as string || 'other';

  if (!name || !repoUrl) {
    return { success: false, message: 'Name and Repo URL are required' };
  }

  try {
    // 1. Create DB Record
    const project = await prisma.project.create({
      data: { 
        name, 
        repoUrl, 
        domain, 
        port, 
        preset, 
        status: 'deploying',
        webhookSecret: crypto.randomUUID()
      }
    });

    // 2. Clone
    const cloneRes = await AppManager.clone(repoUrl, name);
    if (!cloneRes.success) throw new Error(`Clone failed: ${cloneRes.stderr || (cloneRes as any).error}`);
    
    // 3. Install
    const installRes = await AppManager.install(name, preset);
    if (!installRes.success) throw new Error(`Install failed: ${installRes.stderr}`);

    // 4. Start
    const startRes = await AppManager.start(name, port, startCommand, preset);
    if (!startRes.success) throw new Error(`Start failed: ${startRes.stderr}`);

    // 5. Nginx (if domain provided)
    if (domain) {
      await NginxManager.createConfig(name, domain, port);
    }
    
    // Update DB
    await prisma.project.update({
        where: { id: project.id },
        data: { status: 'running' }
    });

    revalidatePath('/');
    return { success: true, message: 'Deployed successfully' };

  } catch (error: any) {
    console.error(error);
    // Update DB to error
    await prisma.project.updateMany({
        where: { name },
        data: { status: 'error' }
    });
    return { success: false, message: error.message };
  }
}

export async function deleteApp(id: string, name: string) {
    await AppManager.delete(name);
    // Remove Nginx config manually if needed, or update NginxManager to have delete
    // For now, just DB and Files
    await prisma.project.delete({ where: { id } });
    revalidatePath('/');
}

export async function redeployApp(id: string, name: string) {
    try {
        const project = await prisma.project.findUnique({ where: { id } });
        if (!project) throw new Error("Project not found");

        // 1. Create Deployment Record Synchronously
        const deployment = await prisma.deployment.create({
            data: {
                projectId: id,
                status: 'building',
                logs: 'Starting deployment...\n'
            }
        });

        // 2. Fire Async Build (Fire-and-forget)
        // We do NOT await this. It runs in the background.
        // 2. Fire Async Build (Fire-and-forget)
        // We do NOT await this. It runs in the background.
        runBuildProcess(deployment.id, id, name, project.preset, project.port).catch(console.error);
        
        // 3. Redirect Immediately to the new deployment page
        redirect(`/project/${name}/deployments/${deployment.id}`);
        
    } catch (e: any) {
        // Only catch errors from the synchronous creation part or redirect
        if (e.message === 'NEXT_REDIRECT') throw e;
        console.error("Redeploy synchronous error:", e);
        return { success: false, error: e.message || String(e) };
    }
}

    try {
        const { stdout } = await System.run(`cat .env || echo ""`, `/srv/${name}`);
        return stdout;
    } catch {
        return "";
    }
}

export async function saveEnv(name: string, content: string) {
    try {
        // Simple write
        const fs = require('fs/promises');
        await fs.writeFile(`/srv/${name}/.env`, content);
        // Restart app to apply changes
        await AppManager.stop(name);
        const project = await prisma.project.findUnique({ where: { name } });
        if (project) {
             await AppManager.start(name, project.port);
        }
        return { success: true };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
}

export async function getGitHubStatus() {
    try {
        // 'gh api user' returns the authenticated user's JSON
        const { stdout } = await System.run('gh api user');
        const user = JSON.parse(stdout);
        return { connected: true, user: user.login };
    } catch {
        return { connected: false };
    }
}

export async function authenticateGitHubAction(token: string) {
    const res = await AppManager.authenticateGitHub(token);
    if (res.success) {
        revalidatePath('/');
        return { success: true };
    }
    return { success: false, message: res.stderr || "Authentication failed" };
}

export async function getProjectMetrics(name: string) {
    return await AppManager.getMetrics(name);
}

export async function getProjectLogs(name: string) {
    const res = await AppManager.getLogs(name);
    return res.stdout + (res.stderr ? `\nERROR:\n${res.stderr}` : '');
}

export async function stopProject(name: string) {
    await AppManager.stop(name);
    // update db status?
    await prisma.project.updateMany({ where: { name }, data: { status: 'stopped' }});
    revalidatePath('/');
    revalidatePath(`/project/${name}`);
}

export async function restartProject(name: string) {
     const project = await prisma.project.findFirst({ where: { name }});
     if(project) {
        await AppManager.start(name, project.port, undefined, project.preset);
        await prisma.project.updateMany({ where: { name }, data: { status: 'running' }});
        revalidatePath('/');
        revalidatePath(`/project/${name}`);
     }
}

export async function rotateWebhookSecret(name: string) {
    await prisma.project.update({
        where: { name },
        data: { webhookSecret: crypto.randomUUID() } // Simple UUID as new secret
    });
    revalidatePath(`/project/${name}`);
}
