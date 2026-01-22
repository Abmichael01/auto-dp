
'use server';

import { prisma } from '@/lib/db';
import { NginxManager } from '@/lib/system';
import { revalidatePath } from 'next/cache';

export async function getPlatformSettings() {
    const settings = await prisma.globalSetting.findMany();
    const map = Object.fromEntries(settings.map((s: any) => [s.key, s.value]));

    return {
        appUrl: map['APP_URL'] || process.env.NEXT_PUBLIC_APP_URL || "",
        sslEmail: map['SSL_EMAIL'] || process.env.SSL_EMAIL || "",
        githubToken: map['GITHUB_TOKEN'] || "",
        smtpHost: map['SMTP_HOST'] || "",
        smtpPort: map['SMTP_PORT'] || "587",
        smtpUser: map['SMTP_USER'] || "",
        smtpPass: map['SMTP_PASS'] || "",
        smtpFrom: map['SMTP_FROM'] || "",
        smtpSecure: map['SMTP_SECURE'] || "false",
        isSetup: !!map['ROOT_PASSWORD']
    };
}

export async function savePlatformSettings(data: {
    appUrl?: string,
    sslEmail?: string,
    githubToken?: string,
    rootPassword?: string,
    smtpHost?: string,
    smtpPort?: string,
    smtpUser?: string,
    smtpPass?: string,
    smtpFrom?: string,
    smtpSecure?: string
}) {
    const simpleKeys = {
        'APP_URL': data.appUrl,
        'SSL_EMAIL': data.sslEmail,
        'GITHUB_TOKEN': data.githubToken,
        'SMTP_HOST': data.smtpHost,
        'SMTP_PORT': data.smtpPort,
        'SMTP_USER': data.smtpUser,
        'SMTP_PASS': data.smtpPass,
        'SMTP_FROM': data.smtpFrom,
        'SMTP_SECURE': data.smtpSecure
    };

    // Executing database operations sequentially to prevent race condition with file storage
    try {
        for (const [key, value] of Object.entries(simpleKeys)) {
            if (value !== undefined) {
                await prisma.globalSetting.upsert({
                    where: { key },
                    update: { value: String(value) },
                    create: { key, value: String(value) }
                });
            }
        }

        if (data.rootPassword) {
            const bcrypt = require('bcryptjs');
            const hash = await bcrypt.hash(data.rootPassword, 10);
            await prisma.globalSetting.upsert({
                where: { key: 'ROOT_PASSWORD' },
                update: { value: hash },
                create: { key: 'ROOT_PASSWORD', value: hash }
            });

            // Harden security on first setup
            const { SecurityManager } = await import('@/lib/system');
            await SecurityManager.harden().catch(console.error);
        }

        revalidatePath('/settings');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function addNginxAdminProxy(nginxConfigName: string) {
    try {
        const res = await NginxManager.addAdminLocation(nginxConfigName);
        return res;
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function restartPlatformAction() {
    const { exec } = require('child_process');
    exec('sudo systemctl restart auto-dp');
    return { success: true };
}

export async function getGitHubStatus() {
    try {
        const { System } = await import('@/lib/system');
        // gh api user returns JSON of the authenticated user
        const res = await System.run('gh api user');
        if (res.success) {
            try {
                const user = JSON.parse(res.stdout);
                return { connected: true, user: user.login };
            } catch {
                return { connected: true, user: 'authenticated' };
            }
        }
        return { connected: false, user: null };
    } catch (e) {
        return { connected: false, user: null };
    }
}

export async function authenticateGitHubAction(token: string) {
    try {
        const { GitManager } = await import('@/lib/system');
        const res = await GitManager.authenticateGitHub(token);
        if (res.success) {
            // Also save it to DB
            const { prisma } = await import('@/lib/db');
            await prisma.globalSetting.upsert({
                where: { key: 'GITHUB_TOKEN' },
                update: { value: token },
                create: { key: 'GITHUB_TOKEN', value: token }
            });
            return { success: true };
        }
        return { success: false, message: res.stderr };
    } catch (e: any) {
        return { success: false, message: e.message };
    }
}
