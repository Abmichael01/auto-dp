
'use server';


import { PgManager, RedisManager } from '@/lib/system';
import { CloudStorage } from '@/lib/system/cloud_storage';
import { revalidatePath } from 'next/cache';
import crypto from 'crypto';

export async function listDatabases() {
    const pgDbs = await PgManager.listDbs();
    const metadata = await CloudStorage.list();

    return pgDbs.map((db: any) => {
        const meta = metadata.find((m: any) => m.name === db.name && m.type === 'postgres');
        return {
            ...db,
            password: meta?.password,
            username: meta?.username || `user_${db.name}`,
            port: 5432
        };
    });
}

export async function listRedisInstances() {
    const redisInstances = await RedisManager.listInstances();
    const metadata = await CloudStorage.list();

    return redisInstances.map((r: any) => {
        const meta = metadata.find((m: any) => m.name === r.name && m.type === 'redis');
        return {
            ...r,
            password: meta?.password,
            port: 6380 // Secure External Port
        };
    });
}

export async function createDatabase(name: string) {
    try {
        const password = crypto.randomBytes(16).toString('hex');
        await PgManager.createDb(name, password);

        await CloudStorage.add({
            name,
            type: 'postgres',
            status: 'online',
            username: `user_${name}`,
            password,
            port: 5432
        });

        revalidatePath('/databases');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function createRedisInstance(name: string) {
    try {
        const password = crypto.randomBytes(16).toString('hex');
        await RedisManager.createInstance(name, password);

        await CloudStorage.add({
            name,
            type: 'redis',
            status: 'online',
            password,
            port: 6380 // Secure External Port
        });

        revalidatePath('/databases');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function deleteDatabase(name: string) {
    try {
        await PgManager.deleteDb(name);
        await CloudStorage.remove(name, 'postgres');
        revalidatePath('/databases');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function deleteRedisInstance(name: string) {
    try {
        await RedisManager.deleteInstance(name);
        await CloudStorage.remove(name, 'redis');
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
