#!/bin/bash
set -e

# AutoDP Installer
# Zero-config setup for Ubuntu servers.

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

if [ "$EUID" -ne 0 ]; then
  echo -e "${BLUE}Please run as root${NC}"
  exit 1
fi

echo -e "${BLUE}🚀 Starting AutoDP Installation...${NC}"

# 1. System Dependencies
echo -e "${BLUE}📦 Installing system dependencies...${NC}"
apt-get update -qq
export DEBIAN_FRONTEND=noninteractive
apt-get install -y -qq curl git unzip build-essential \
    python3 python3-pip python3-venv python3-dev \
    pkg-config libcairo2-dev libpq-dev libjpeg-dev zlib1g-dev \
    nginx postgresql socat acl certbot python3-certbot-nginx

# 2. Node.js (v20)
if ! command -v node &> /dev/null; then
    echo -e "${BLUE}📦 Installing Node.js...${NC}"
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y -qq nodejs
fi
npm install -g pnpm pm2 tsx

# 3. Application Setup
APP_DIR="/srv/auto-dp"
# If running from within the directory, use it. Otherwise assume clone.
if [ ! -d "$APP_DIR" ]; then
    echo -e "${BLUE}📂 Directory $APP_DIR not found. Please clone the repository there first.${NC}"
    exit 1
fi

cd $APP_DIR

echo -e "${BLUE}🔐 Generating environment configuration...${NC}"
# Generate .env if it doesn't exist
if [ ! -f ".env" ]; then
    AUTH_SECRET=$(openssl rand -base64 32)
    cat > .env <<EOF
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_APP_URL=http://localhost:3000
PORT=3000
AUTH_SECRET="$AUTH_SECRET"
AUTH_TRUST_HOST=true
SSL_EMAIL=
EOF
    echo -e "${GREEN}✓ .env created${NC}"
fi

echo -e "${BLUE}📥 Installing Npm packages...${NC}"
# Create deployer user if missing
if ! id "deployer" &>/dev/null; then
    useradd -m -s /bin/bash deployer
fi
chown -R deployer:deployer $APP_DIR

# Run install as deployer to avoid permission issues later
sudo -u deployer pnpm install --frozen-lockfile
sudo -u deployer pnpm prisma generate
sudo -u deployer pnpm prisma db push

echo -e "${BLUE}🏗️  Building application...${NC}"
sudo -u deployer pnpm build

# 4. Systemd Service
echo -e "${BLUE}⚙️  Configuring Service...${NC}"
cat > /etc/systemd/system/auto-dp.service <<EOF
[Unit]
Description=AutoDP Platform
After=network.target

[Service]
Type=simple
User=deployer
Group=deployer
WorkingDirectory=$APP_DIR
Environment=NODE_ENV=production
# Next.js start
ExecStart=/usr/bin/node $APP_DIR/node_modules/.bin/next start -p 3000
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable auto-dp
systemctl restart auto-dp

# 5. SUDOERS for Deployer (Critical for Nginx/System ops)
if [ ! -f "/etc/sudoers.d/deployer" ]; then
    cat > /etc/sudoers.d/deployer <<EOF
deployer ALL=(root) NOPASSWD: /usr/bin/systemctl reload nginx, /usr/bin/systemctl daemon-reload, /usr/bin/systemctl restart *, /usr/bin/systemctl stop *, /usr/bin/systemctl enable *, /usr/bin/systemctl disable *, /usr/bin/systemctl status *, /usr/bin/mv, /usr/bin/ln, /usr/bin/tee, /usr/bin/rm, /usr/bin/chown, /usr/bin/chmod, /usr/bin/certbot
EOF
    chmod 0440 /etc/sudoers.d/deployer
fi

echo -e "${GREEN}✅ Installation Complete!${NC}"
echo -e "Go to http://$(curl -s ifconfig.me):3000 to finish setup."
