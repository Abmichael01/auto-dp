
import { prisma } from '@/lib/db';
import { AppManager } from '@/lib/system';

export async function runBuildProcess(deploymentId: string, projectId: string, appName: string, preset: string, port: number) {
    let logs = "";
    
    // Helper to append logs to local string and DB
    // In production, you might want to debounce this DB update
    const appendLog = async (newLogs: string) => {
            logs += newLogs;
            await prisma.deployment.update({ where: { id: deploymentId }, data: { logs } });
    };

    try {
        const project = await prisma.project.findUnique({ where: { id: projectId } });
        if (!project) throw new Error("Project not found");

        // Pull
        await appendLog("Pulling latest changes...\n");
        const pullRes = await AppManager.pull(appName);
        await appendLog(`[GIT] ${pullRes.stdout}\n${pullRes.stderr}\n`);
        if (!pullRes.success) throw new Error(`Pull failed: ${pullRes.stderr}`);

        // Stop
        await appendLog("Stopping process...\n");
        await AppManager.stop(appName);

        // Install & Build
        await appendLog("Installing dependencies and building...\n");
        const installRes = await AppManager.install(appName, preset);
        await appendLog(`[BUILD] ${installRes.stdout}\n${installRes.stderr}\n`);
        if (!installRes.success) throw new Error(`Install failed: ${installRes.stderr}`);

        // Start
        await appendLog("Starting application...\n");
        const startRes = await AppManager.start(appName, port, undefined, preset);
        await appendLog(`[START] ${startRes.stdout}\n${startRes.stderr}\n`);
        
        if(!startRes.success) throw new Error(`Start failed: ${startRes.stderr}`);

        await appendLog("Deployment successful!\n");

        await prisma.deployment.update({ 
            where: { id: deploymentId }, 
            data: { status: 'success', logs } 
        });
        
        await prisma.project.update({ where: { id: projectId }, data: { status: 'running' }});
        
    } catch (error: any) {
        console.error(`Background Build Error for ${appName}:`, error);
        await appendLog(`\nERROR: ${error.message}\n`);
        await prisma.deployment.update({ 
            where: { id: deploymentId }, 
            data: { status: 'failed', logs } 
        });
        await prisma.project.update({ where: { id: projectId }, data: { status: 'error' }});
    }
}
