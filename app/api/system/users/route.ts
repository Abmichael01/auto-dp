
import { UserManager } from '@/lib/system/users';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const users = await UserManager.listUsers();
        return NextResponse.json({ users });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const { username, sudoPassword } = await req.json();
        if (!username) {
            return NextResponse.json({ error: 'Username is required' }, { status: 400 });
        }

        const result = await UserManager.createUser(username, sudoPassword);
        if (!result.success) {
            return NextResponse.json({ error: result.message }, { status: 400 });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
