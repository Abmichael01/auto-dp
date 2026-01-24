# Auto-Deploy Platform - Developer & Deployment Guide

## Overview
This is a self-hosted PaaS (Platform as a Service) that allows you to deploy Next.js, React, Vite, and Django applications directly from GitHub. It automatically handles cloning, building, Nginx reverse proxy configuration, SSL certificates, and process management.

## System Requirements
- **OS**: Ubuntu 22.04 LTS or newer (recommended)
- **Node.js**: v18+ (tested with v20)
- **Package Manager**: pnpm (version 9+)
- **Web Server**: Nginx
- **Version Control**: Git
- **Process Manager**: Systemd (native)

## Installation

### 1. Quick Install Script
We provide a single script to handle dependencies, cloning, and basic setup.

```bash
curl -fsSL https://raw.githubusercontent.com/Abmichael01/auto-dp/main/install.sh | sudo bash
```

### 2. Manual Installation (Alternative)
If you prefer manual setup:

1.  **Install Dependencies**:
    ```bash
    sudo apt-get update && sudo apt-get install -y nginx git certbot python3-certbot-nginx build-essential
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs
    npm install -g pnpm
    ```

2.  **Clone & Build**:
    ```bash
    git clone https://github.com/Abmichael01/auto-dp.git /srv/auto-dp
    cd /srv/auto-dp
    pnpm install
    pnpm build
    ```

3.  **Start Service**:
    The platform includes a helper to generating the systemd service.
    ```bash
    # Run the setup wizard (optional) or just start manual
    sudo npm run start
    ```

## Configuration & Usage

Once installed, access the web interface at your server's IP (port 3002).

### ⚙️ Initial Setup via UI
1.  **Create Admin User**: The first time you visit, you'll be prompted to set up the root admin account.
2.  **System User**: Go to **Settings -> Platform** to configure which system user runs deployments. You can create a new user (e.g., `deployer`) directly from here!
3.  **Domain & SSL**: Configure your domain in the settings. SSL is automated.

### 🚀 Deploying Applications
1.  **Add Project**: Enter your GitHub repo URL.
2.  **Monorepos**: Use the **Project Path** field to deploy specific subdirectories (e.g., `/frontend`).
3.  **Deploy**: The platform handles cloning, building, and serving.

### 🔍 Troubleshooting
- **Build Logs**: `sudo journalctl -u auto-dp -f`
- **Permissions**: Ensure the selected system user has access to `/srv`. The UI handles most permission fixes automatically.
