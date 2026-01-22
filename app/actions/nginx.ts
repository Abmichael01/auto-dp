
'use server';

import { NginxManager, SslManager } from '@/lib/system';
import { revalidatePath } from 'next/cache';

export async function getNginxConfig(name: string) {
    return await NginxManager.get(name);
}

export async function saveNginxConfig(name: string, content: string) {
    try {
        await NginxManager.update(name, content);
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function listNginxConfigs() {
    const files = await NginxManager.list();
    const configs = [];
    for (const file of files) {
        const content = await NginxManager.get(file);
        const match = content.match(/server_name\s+([^;]+);/);
        const domain = match ? match[1].trim() : file;
        configs.push({ name: file, domain });
    }
    return configs;
}

export async function checkDomainDns(domain: string) {
    try {
        const result = await SslManager.checkDns(domain);
        return { success: true, ...result };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function enableProjectSsl(name: string, email: string) {
    try {
        const config = await NginxManager.get(name);
        const match = config.match(/server_name\s+(.*?);/);
        if (!match) throw new Error("Could not find server_name in config");
        const domain = match[1].trim();
        const dns = await SslManager.checkDns(domain);
        if (!dns.matches) throw new Error(`DNS verification failed for ${domain}.`);
        const res = await SslManager.enableSsl(domain, email);
        if (!res.success) throw new Error(res.stderr || "Certbot failed");
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function updateNginxConfig(appName: string, content: string) {
    try {
        await NginxManager.update(appName, content);
        revalidatePath(`/project/${appName}`);
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function generateSsl(domain: string, email: string) {
    try {
        const dns = await SslManager.checkDns(domain);
        if (!dns.matches) return { success: false, error: `DNS check failed.` };
        await SslManager.enableSsl(domain, email, true);
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}
