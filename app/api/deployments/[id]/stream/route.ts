import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const lastLength = parseInt(searchParams.get('lastLength') || '0');
    
    const deployment = await prisma.deployment.findUnique({
      where: { id }
    });
    
    if (!deployment) {
      return NextResponse.json(
        { error: 'Deployment not found' },
        { status: 404 }
      );
    }
    
    // Return only new logs since last fetch (incremental update)
    const fullLogs = deployment.logs || '';
    const newLogs = fullLogs.substring(lastLength);
    
    return NextResponse.json({
      id: deployment.id,
      status: deployment.status,
      logs: fullLogs,
      newLogs,
      logsLength: fullLogs.length,
      hasNewContent: newLogs.length > 0,
    });
  } catch (error) {
    console.error('Failed to stream deployment logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch deployment logs' },
      { status: 500 }
    );
  }
}
