
import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { key, value } = await req.json();

        if (key !== 'PLATFORM_USER') {
            return NextResponse.json({ error: 'Invalid config key' }, { status: 400 });
        }

        await db.globalSetting.upsert({
            where: { key },
            create: { key, value },
            update: { value }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
