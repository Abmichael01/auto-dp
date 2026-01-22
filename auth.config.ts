import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
    pages: {
        signIn: '/login',
    },
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isOnLogin = nextUrl.pathname.startsWith('/login');
            const isOnSetup = nextUrl.pathname.startsWith('/setup');

            // Allow login and setup pages
            if (isOnLogin || isOnSetup) {
                return true;
            }

            // Everything else requires login
            if (!isLoggedIn) {
                return false; // Will redirect to /login
            }

            return true;
        },
    },
    providers: [], // Configured in auth.ts
} satisfies NextAuthConfig;
