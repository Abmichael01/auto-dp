# AI Context & Setup Guide

This project is **AutoDP**, a self-hosted deployment platform. Use this guide to understand the codebase quickly.

## Technical Stack
- **Framework**: Next.js 15+ (App Router)
- **Language**: TypeScript
- **Package Manager**: **PNPM** (Strictly do NOT use npm or yarn)
- **Database**: Custom JSON-based adapter (`lib/db/index.ts`) simulating Prisma API.
- **Styling**: Tailwind CSS + Shadcn UI
- **Process Manager**: PM2 (for managing deployed apps)
- **Web Server**: Nginx (as reverse proxy)

## Key Files to Read First
1. `lib/db/index.ts`: Understand how data is stored (JSON files in `storage/`).
2. `lib/system/nginx.ts`: Nginx configuration logic and path-based routing.
3. `app/actions/projects.ts`: Core server actions for deployments and settings.
4. `lib/builder.ts`: The build and deployment pipeline logic.

## Common Commands
- Build Platform: `pnpm build`
- Start Dev: `pnpm dev`
- Database Generation: `npx prisma generate` (Used only for types, the actual DB is JSON)

## Deployment Architecture
- Apps are cloned to `/srv/[app-name]`
- Nginx configs are stored in `/srv/nginx/` and linked to `/etc/nginx/sites-enabled/`
- Logs are streamed via SSE (Server-Sent Events) from `/var/log/nginx/apps/`
