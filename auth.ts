import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import bcrypt from 'bcryptjs';
import { authConfig } from './auth.config';

declare global {
    var lastAlertTime: number | undefined;
}

async function verifyRootPassword(password: string) {
    try {
        const rootSetting = await prisma.globalSetting.findFirst({
            where: { key: 'ROOT_PASSWORD' }
        });
        if (!rootSetting) return null;

        const match = await bcrypt.compare(password, rootSetting.value);
        if (match) {
            return { id: 'root', email: 'root@autodp.admin', name: 'Root Manager' };
        }
    } catch (e) {
        console.error('Failed to verify root password:', e);
    }
    return null;
}

export const { auth, signIn, signOut, handlers } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({
                        email: z.string().email().optional().or(z.literal('')),
                        password: z.string().min(4)
                    })
                    .safeParse(credentials);

                if (parsedCredentials.success) {
                    const { password } = parsedCredentials.data;

                    // Verify Root Password (Global Setting)
                    const rootUser = await verifyRootPassword(password);
                    if (rootUser) return rootUser;
                }

                console.log('Invalid credentials');

                // Security Alert Logic
                try {
                    const now = Date.now();
                    // Simple rate limit: 1 email per minute per server instance
                    if (!global.lastAlertTime || (now - global.lastAlertTime > 60000)) {
                        global.lastAlertTime = now;
                        const { EmailService } = await import('@/lib/email');
                        // We don't have IP here easily in authorize, but we can send time and email attempted
                        const attemptedEmail = (credentials as any).email || 'root';
                        await EmailService.sendSecurityAlert(`Failed login attempt for user: ${attemptedEmail} at ${new Date().toISOString()}`);
                    }
                } catch (e) {
                    console.error('Failed to send security alert:', e);
                }

                return null;
            },
        }),
    ],
});
