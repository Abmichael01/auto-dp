import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const deployment = await prisma.deployment.findUnique({
      where: { id }
    });
    
    if (!deployment) {
      return NextResponse.json(
        { error: 'Deployment not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(deployment);
  } catch (error) {
    console.error('Failed to fetch deployment logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch deployment logs' },
      { status: 500 }
    );
  }
}
