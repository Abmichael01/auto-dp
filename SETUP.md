# AutoDP Setup Guide

AutoDP is a self-hosted PaaS (Platform as a Service) designed to make deploying applications to your VPS effortless. It handles SSL, database provisioning, and zero-downtime deployments automatically.

## Prerequisites

- **Server**: A fresh Ubuntu 22.04 (or newer) VPS.
- **Resources**: Minimum 1GB RAM (2GB+ Recommended).
- **Domain**: A domain name pointing to your server IP (optional but recommended for SSL).

## Installation

AutoDP is designed to be "Zero-Config" in the terminal.

1. **SSH into your server** as `root`.
2. **Clone the repository** to `/srv/auto-dp`:
   ```bash
   mkdir -p /srv/auto-dp
   git clone <YOUR_REPO_URL> /srv/auto-dp
   cd /srv/auto-dp
   ```
3. **Run the Installer**:
   ```bash
   bash install.sh
   ```
   *This script will install Node.js, Nginx, Certbot, build the application, and start the system service automatically.*

## Configuration

Once the installer finishes:

1. Open your browser and navigate to: `http://<YOUR_SERVER_IP>:3000`
2. You will see the **AutoDP Welcome Screen**.
3. Click **"Initialize Platform"**.
4. Follow the setup wizard to:
   - Set your **Master Password**.
   - Configure your **SSL Admin Email** (for Let's Encrypt).
   - (Optional) Set your GitHub Token for private repos.

That's it! You are now ready to deploy applications.

## Usage

### Deploying an App
1. Go to your Dashboard.
2. Click **New Project**.
3. Enter your Git URL (e.g., `https://github.com/user/repo`).
4. Click **Deploy**.
   - AutoDP will detect the project type, build it, generated an Nginx config, and issue an SSL certificate automatically.

### Domain Management
- Point your domain's A record to your server IP.
- In the project settings, enter the domain name.
- AutoDP will automatically regenerate Nginx config and SSL certificates.

## Troubleshooting

- **Logs**: View application logs in the "Runtime Logs" tab of any project.
- **System Logs**: Run `journalctl -u auto-dp -f` on the server to see platform logs.
- **Restart**: If needed, `systemctl restart auto-dp`.
