
'use server';

import { System } from '@/lib/system';
import { revalidatePath } from 'next/cache';

export async function searchPackages(query: string) {
    if (!query || query.length < 2) return [];
    try {
        const { stdout } = await System.run(`apt-cache search ${query} | head -n 20`);
        return stdout.split('\n').filter(Boolean).map(line => {
            const [name, ...desc] = line.split(' - ');
            return { name: name.trim(), description: desc.join(' - ').trim() };
        });
    } catch (e) {
        return [];
    }
}

export async function installPackage(name: string, onProgress?: (log: string) => void) {
    try {
        const res = await System.runRoot(`apt update && apt install -y ${name}`);
        revalidatePath('/packages');
        return res;
    } catch (e: any) {
        return { success: false, stdout: '', stderr: e.message };
    }
}

export async function runCustomCommand(command: string) {
    try {
        return await System.run(command);
    } catch (e: any) {
        return { success: false, stdout: '', stderr: e.message };
    }
}
