
import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';

export const dynamic = 'force-dynamic';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ name: string }> }
) {
    const { name } = await params;

    const encoder = new TextEncoder();
    const stream = new TransformStream();
    const writer = stream.writable.getWriter();

    const processes: ReturnType<typeof spawn>[] = [];

    // 1. Stream app service logs from journalctl
    const journalLogs = spawn('journalctl', ['-u', name, '-f', '-n', '50', '--no-pager']);
    processes.push(journalLogs);

    // 2. Stream nginx access logs (if file exists)
    const accessLogPath = `/var/log/nginx/apps/${name}.access.log`;
    const tailAccess = spawn('tail', ['-F', '-n', '20', accessLogPath]);
    processes.push(tailAccess);

    const sendLine = (line: string, source: 'app' | 'nginx') => {
        if (line.trim()) {
            const prefix = source === 'nginx' ? '[HTTP] ' : '';
            writer.write(encoder.encode(`data: ${JSON.stringify(prefix + line)}\n\n`));
        }
    };

    // Forward journalctl stdout
    journalLogs.stdout.on('data', (data) => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
            sendLine(line, 'app');
        }
    });

    journalLogs.stderr.on('data', (data) => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
            if (line.trim()) {
                sendLine('ERROR: ' + line, 'app');
            }
        }
    });

    // Forward nginx access log (tail -F will wait if file doesn't exist)
    tailAccess.stdout.on('data', (data) => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
            sendLine(line, 'nginx');
        }
    });

    // Ignore tail stderr (file not found is expected for some apps)
    tailAccess.stderr.on('data', () => { });

    let isClosed = false;
    const cleanup = () => {
        if (isClosed) return;
        isClosed = true;

        for (const p of processes) {
            try { p.kill(); } catch { }
        }
        try { writer.close(); } catch { }
    };

    journalLogs.on('close', cleanup);
    request.signal.addEventListener('abort', cleanup);

    return new NextResponse(stream.readable, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        },
    });
}
