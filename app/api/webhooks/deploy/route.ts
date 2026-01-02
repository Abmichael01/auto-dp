
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { runBuildProcess } from '@/lib/builder';
import crypto from 'crypto';

export async function POST(req: NextRequest) {
    try {
        const bodyText = await req.text();
        // Try parsing JSON, but body might be empty if query params used
        let payload: any = {};
        try { payload = JSON.parse(bodyText); } catch {}
        
        const query = req.nextUrl.searchParams;
        
        // 1. Identify Repo
        // GitHub: repository.name
        // Manual: ?repo=name OR body.repo
        const repoName = payload.repository?.name || query.get('repo') || payload.repo;
        
        if (!repoName) {
            return NextResponse.json({ error: 'Repository name not found. Use ?repo=name or GitHub webhook.' }, { status: 400 });
        }

        const project = await prisma.project.findUnique({ where: { name: repoName } });
        if (!project) {
            return NextResponse.json({ error: `Project '${repoName}' not found.` }, { status: 404 });
        }

        // 2. Authenticate
        const signature = req.headers.get('x-hub-signature-256');
        const manualSecret = query.get('secret') || payload.secret;
        let isAuthenticated = false;

        if (signature) {
            // GitHub HMAC Verification
            const hmac = crypto.createHmac('sha256', project.webhookSecret);
            const digest = 'sha256=' + hmac.update(bodyText).digest('hex');
            // Timing safe check
            isAuthenticated = crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
        } else if (manualSecret) {
            // Simple Secret Verification
            isAuthenticated = manualSecret === project.webhookSecret;
        }

        if (!isAuthenticated) {
            return NextResponse.json({ error: 'Unauthorized. Invalid secret or signature.' }, { status: 403 });
        }

        // 3. Trigger Build
        // Create deployment record first
        const deployment = await prisma.deployment.create({
            data: {
                projectId: project.id,
                status: 'building',
                logs: 'Webhook triggered deployment...\n',
                commit: payload.after || payload.head_commit?.id // Store commit hash if available
            }
        });

        // Fire and forget build
        runBuildProcess(deployment.id, project.id, project.name, project.preset, project.port).catch(console.error);

        return NextResponse.json({ 
            success: true, 
            message: 'Deployment triggered', 
            deploymentId: deployment.id 
        });

    } catch (error: any) {
        console.error('Webhook Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
