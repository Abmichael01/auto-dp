<div align="center">

# 🚀 AutoDp

**The self-hosted PaaS you've always wanted.**  
Deploy apps from GitHub in seconds. Manage databases. Secure everything automatically.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org)
[![Next.js](https://img.shields.io/badge/Next.js-16-black.svg)](https://nextjs.org)

</div>

---

## ✨ What is AutoDp?

AutoDp is an **open-source, self-hosted deployment platform** that turns any Linux server into your personal Vercel. Deploy full-stack apps directly from GitHub, manage PostgreSQL databases and Redis cache, handle SSL certificates — all from a beautiful dashboard.

> Think: Heroku + PlanetScale + Vercel, running on your own server.

---

## 🎯 Features

| Feature | Description |
|---|---|
| 🚀 **One-Click Deployments** | Connect GitHub, pick a repo, and deploy in seconds |
| 🔍 **Smart Framework Detection** | Auto-detects Next.js, Vite, Django and suggests settings |
| 🗂️ **Monorepo Support** | Deploy from any subdirectory in a monorepo |
| 🐘 **Managed PostgreSQL** | Create databases with tenant-isolated users and SSL enforcement |
| ⚡ **Managed Redis** | Provision Redis instances with Native TLS encryption |
| 🔒 **Automatic SSL** | Let's Encrypt certificates via Certbot, auto-renewed |
| 🌐 **Nginx Reverse Proxy** | Auto-configured per project — no manual config needed |
| 📊 **Live Metrics** | Real-time CPU, RAM, and request logs per project |
| 📋 **Deployment History** | Full log history + rollback to any previous deployment |
| 🔗 **Webhooks** | Auto-deploy on every GitHub push via HMAC-verified webhooks |
| 📦 **Package Manager** | Install system packages from the dashboard |
| 🔑 **Env Variables** | Per-project environment variable manager |

---

## ⚡ Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/YOUR_USERNAME/auto-dp/main/install.sh | bash
```

That's it! The script will:
1. Clone the repo to `/opt/auto-dp`
2. Auto-detect your server's public IP
3. Generate a secure `NEXTAUTH_SECRET`
4. Install dependencies and build the app
5. Start it with PM2 and set it to auto-start on reboot

---

## 📋 Requirements

| Dependency | Version | Install |
|---|---|---|
| **OS** | Ubuntu 22.04+ / Debian 12+ | — |
| **Node.js** | 20+ | `curl -fsSL https://deb.nodesource.com/setup_20.x \| sudo bash -` |
| **npm** | 9+ | Included with Node |
| **PostgreSQL** | 14+ | `sudo apt install postgresql` |
| **Redis** | 7+ | `sudo apt install redis-server` |
| **Nginx** | Any | `sudo apt install nginx` |
| **Certbot** | Any | `sudo apt install certbot python3-certbot-nginx` |
| **PM2** | Any | `sudo npm install -g pm2` |
| **GitHub CLI** | Any | `sudo apt install gh` |

---

## 🔧 Manual Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/auto-dp.git
cd auto-dp
```

### 2. Configure environment

```bash
cp .env.example .env
nano .env
```

Fill in your values:

```env
NEXT_PUBLIC_APP_URL=https://your-domain.com
NEXT_PUBLIC_HOST_IP=your.server.ip
NEXTAUTH_SECRET=<run: openssl rand -base64 32>
SSL_EMAIL=your@email.com
```

### 3. Install & build

```bash
npm install
npx prisma generate
npx prisma db push
npm run build
```

### 4. Start with PM2

```bash
pm2 start npm --name "auto-dp" -- run start
pm2 save && pm2 startup
```

### 5. Configure Nginx (reverse proxy)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/auto-dp /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 6. Enable SSL

```bash
sudo certbot --nginx -d your-domain.com
```

### 7. First Login

Visit `https://your-domain.com` — you'll be taken through the **Setup Wizard** to create your admin credentials.

---

## 🔐 Security

AutoDp is built with a **"Secure by Default"** philosophy:

- **PostgreSQL**: External connections require `sslmode=require`. Each database has its own isolated user with minimal permissions.
- **Redis**: Native TLS enabled on port `6380` for external access. Internal connections use standard port `6379`.
- **Webhooks**: GitHub webhooks verified with HMAC SHA-256 signatures.
- **Secrets**: All credentials stored in `data/` which is **gitignored** and never committed.
- **Sessions**: NextAuth.js with signed, encrypted JWT sessions.

---

## 🏗️ Architecture

```
your-domain.com (Nginx)
       │
       ├── / ──────────────── AutoDp Dashboard (Next.js :3002)
       │                         │
       │                         ├── Postgres Manager (pg, ssl)
       │                         ├── Redis Manager (ioredis, tls)
       │                         ├── Nginx Manager (auto-config)
       │                         ├── Git Manager (gh cli)
       │                         └── PM2 Process Manager
       │
       ├── /project-a ──────── Deployed App A (:3100)
       ├── /project-b ──────── Deployed App B (:3101)
       └── ...
```

---

## 📁 Project Structure

```
auto-dp/
├── app/
│   ├── (dashboard)/       # All dashboard pages
│   │   ├── databases/     # PostgreSQL management
│   │   ├── redis/         # Redis management
│   │   ├── deploy/        # Deployment flow
│   │   ├── project/[name] # Project detail
│   │   └── settings/      # Platform settings
│   ├── actions/           # Server actions (backend logic)
│   └── api/               # REST API routes (webhooks, metrics)
├── components/            # React UI components
├── lib/
│   ├── system/            # Core managers (Nginx, Git, DB, Redis)
│   └── db.ts              # Prisma client
├── prisma/                # Database schema
├── data/                  # Runtime data (gitignored!)
├── .env.example           # Template — copy to .env
└── install.sh             # One-command installer
```

---

## 🔄 Auto-Deploy with GitHub Webhooks

1. Go to your GitHub repo → **Settings → Webhooks → Add webhook**
2. Set Payload URL: `https://your-domain.com/api/webhooks/deploy`
3. Content type: `application/json`
4. Secret: Find it in your project settings inside the dashboard
5. Events: Just the `push` event

From now on, every push to your repo triggers an automatic deploy.

---

## 🛠️ Common Commands

```bash
# View logs
pm2 logs auto-dp

# Restart
pm2 restart auto-dp

# Update to latest version
git pull && npm install && npm run build && pm2 restart auto-dp

# Check Redis
redis-cli ping

# Check PostgreSQL
sudo -u postgres psql -c "\l"
```

---

## 🗺️ Roadmap

- [ ] Object Storage (MinIO / S3-compatible)
- [ ] Deployment preview URLs for GitHub PRs
- [ ] Team invitations and role-based access
- [ ] Cron job scheduler UI
- [ ] Redis stats panel (memory, hit rate, key count)
- [ ] Global search across projects and logs

---

## 📄 License

MIT License — free for personal and commercial use.

---

<div align="center">
Built with ❤️ by the AutoDp team. Star ⭐ the repo if this saved you money on hosting!
</div>
