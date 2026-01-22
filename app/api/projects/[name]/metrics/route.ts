
import { NextRequest, NextResponse } from 'next/server';
import { AppManager } from '@/lib/system';

export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ name: string }> }
) {
    const { name } = await params;
    
    if (!name) {
        return NextResponse.json({ error: 'Project name required' }, { status: 400 });
    }

    try {
        const metrics = await AppManager.getMetrics(name);
        if (!metrics) {
            // If app is stopped or not found in PM2, return zeroed metrics rather than 404
            // so the UI can show "0% CPU" etc.
            return NextResponse.json({
                cpu: 0,
                memory: 0,
                uptime: 0,
                status: 'stopped'
            });
        }
        return NextResponse.json(metrics);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch metrics' }, { status: 500 });
    }
}
