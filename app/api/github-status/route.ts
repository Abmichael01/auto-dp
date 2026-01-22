import { NextResponse } from 'next/server';
import { getGitHubStatus } from '@/app/actions';

export async function GET() {
  try {
    const status = await getGitHubStatus();
    return NextResponse.json(status);
  } catch (error) {
    return NextResponse.json(
      { connected: false, user: null, error: 'Failed to check GitHub status' },
      { status: 500 }
    );
  }
}
