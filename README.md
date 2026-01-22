# Auto-DP: The Self-Hostable PaaS

Auto-DP is a lightweight, open-source Platform-as-a-Service (PaaS) that lets you easily deploy and manage applications on your own VPS. It handles reverse proxies (Nginx), SSL certificates (Certbot), and process management (PM2) automatically.

## Features

-   🚀 **Easy Deployment**: Deploy Node.js, Python, or Docker apps with a click (or git push).
-   🔒 **Secure**: Built-in authentication and unified permissions model.
-   🌐 **Auto-HTTPS**: Automatic SSL certificate generation via Let's Encrypt.
-   🛠️ **Dashboard**: Manage projects, logs, and databases from a web UI.

## Getting Started

### Prerequisites

-   A fresh Ubuntu 20.04/22.04/24.04 server (VPS).
-   Root access.

### Installation

1.  SSH into your server as root.
2.  Clone this repository to `/srv/auto-dp` (or your preferred location):
    ```bash
    git clone https://github.com/your-repo/auto-dp.git /srv/auto-dp
    cd /srv/auto-dp
    ```
3.  Run the setup script:
    ```bash
    chmod +x setup.sh
    ./setup.sh
    ```
4.  Follow the prompts to create your **Admin Account**.

### Accessing the Dashboard

Once the setup completes, open your browser and navigate to:
`http://<YOUR_SERVER_IP>:3000`

Login with the email and password you configured during setup.

## Development

To run locally for development:

```bash
# Install dependencies
pnpm install

# Setup Database
pnpm prisma generate
pnpm prisma db push

# Create a local user
npx tsx scripts/create-user.ts admin@example.com password123 Admin

# Run dev server
pnpm dev
```

## License

MIT
