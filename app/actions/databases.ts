
'use server';

import { PgManager } from '@/lib/system';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { prisma } from '@/lib/db';

export async function listDatabases() {
    return await PgManager.listDbs();
}

export async function createDatabase(name: string) {
    try {
        await PgManager.createDb(name);
        revalidatePath('/databases');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function deleteDatabase(name: string) {
    try {
        await PgManager.deleteDb(name);
        revalidatePath('/databases');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function getDatabaseTables(name: string) {
    return await PgManager.getTables(name);
}

export async function importDatabaseDump(dbName: string, formData: FormData) {
    try {
        const file = formData.get('file') as File;
        if (!file) throw new Error("No file provided");

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const tempPath = `/tmp/${crypto.randomUUID()}.sql`;
        const fs = require('fs/promises');
        await fs.writeFile(tempPath, buffer);

        await PgManager.importDump(dbName, tempPath);
        await fs.unlink(tempPath);

        revalidatePath(`/databases/${dbName}`);
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}
