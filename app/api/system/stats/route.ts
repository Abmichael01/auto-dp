
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import os from 'os';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        // DB Stats
        const projects = await prisma.project.findMany();

        const total = projects.length;
        const running = projects.filter((p: any) => p.status === 'running').length;

        // System Stats via OS module (simple)
        // Load Average (1m, 5m, 15m)
        const loadAvg = os.loadavg();
        // Memory
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;

        // Simple CPU usage calculation is hard in one-shot, 
        // using load average as a proxy for "System Health" is common.
        // Or we could try to read /proc/stat but that's complex.
        // Let's use Load Avg [0] / CPUS * 100 as rough percentage.
        const cpus = os.cpus().length;
        const loadPercent = Math.min(100, Math.round((loadAvg[0] / cpus) * 100));

        return NextResponse.json({
            projects: {
                total,
                running
            },
            system: {
                cpuLoad: loadPercent,
                memoryUsed: usedMem,
                memoryTotal: totalMem
            }
        });

    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
    }
}
