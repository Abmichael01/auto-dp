
import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';

export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ name: string }> }
) {
    const { name } = await params;

    // Stream logs from journalctl
    const journalLogs = spawn('journalctl', ['-u', name, '--no-pager']);

    const stream = new ReadableStream({
        start(controller) {
            journalLogs.stdout.on('data', (chunk) => controller.enqueue(chunk));
            journalLogs.stdout.on('end', () => controller.close());
            journalLogs.stderr.on('data', (chunk) => controller.enqueue(chunk));
        },
        cancel() {
            journalLogs.kill();
        }
    });

    return new NextResponse(stream, {
        headers: {
            'Content-Type': 'text/plain',
            'Content-Disposition': `attachment; filename="${name}-full-logs.txt"`,
        },
    });
}
