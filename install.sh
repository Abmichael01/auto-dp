#!/bin/bash
# ============================================================
# AutoDp - One-Line Installer
# Usage: curl -fsSL https://raw.githubusercontent.com/YOU/auto-dp/main/install.sh | bash
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m' # No Color

echo -e "${BOLD}${BLUE}"
echo "  ___        _        ____  "
echo " / _ \__  __| |_ ___ |  _ \ _ __"
echo "| | | \ \/ /| __/ _ \| | | | '_ \\"
echo "| |_| |>  < | || (_) | |_| | |_) |"
echo " \___//_/\_\ \__\___/|____/| .__/"
echo "                           |_|    "
echo -e "${NC}"
echo -e "${GREEN}AutoDp - Your Self-Hosted PaaS${NC}"
echo -e "Secure. Simple. Open Source.\n"

# ---- checks ----
command -v node >/dev/null 2>&1 || { echo -e "${RED}Node.js is required but not installed. Run: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash - && sudo apt install -y nodejs${NC}"; exit 1; }
command -v npm >/dev/null 2>&1  || { echo -e "${RED}npm is required.${NC}"; exit 1; }
command -v git >/dev/null 2>&1  || { echo -e "${RED}git is required: sudo apt install -y git${NC}"; exit 1; }
command -v psql >/dev/null 2>&1 || { echo -e "${YELLOW}PostgreSQL not found. Install: sudo apt install -y postgresql${NC}"; }
command -v redis-cli >/dev/null 2>&1 || { echo -e "${YELLOW}Redis not found. Install: sudo apt install -y redis-server${NC}"; }

echo -e "${GREEN}✓ Node $(node -v) detected${NC}"

# ---- clone ----
INSTALL_DIR="${1:-/opt/auto-dp}"
echo -e "\n${BOLD}Installing to: $INSTALL_DIR${NC}"
sudo mkdir -p "$INSTALL_DIR"
sudo chown $USER:$USER "$INSTALL_DIR"

if [ -d "$INSTALL_DIR/.git" ]; then
    echo -e "${YELLOW}Directory already exists — pulling latest...${NC}"
    git -C "$INSTALL_DIR" pull
else
    git clone https://github.com/YOUR_USERNAME/auto-dp.git "$INSTALL_DIR"
fi

cd "$INSTALL_DIR"

# ---- .env setup ----
if [ ! -f .env ]; then
    echo -e "\n${BOLD}Setting up environment...${NC}"
    cp .env.example .env

    SERVER_IP=$(curl -s ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')
    NEXTAUTH_SECRET=$(openssl rand -base64 32)

    sed -i "s/your.server.ip.here/$SERVER_IP/" .env
    sed -i "s/your-nextauth-secret-here/$NEXTAUTH_SECRET/" .env

    echo -e "${YELLOW}⚠  Please edit .env with your domain and SSL email before starting:${NC}"
    echo -e "   ${BOLD}nano $INSTALL_DIR/.env${NC}\n"
else
    echo -e "${GREEN}✓ .env already exists, skipping...${NC}"
fi

# ---- install deps ----
echo -e "\n${BOLD}Installing dependencies...${NC}"
npm install --legacy-peer-deps

# ---- prisma ----
echo -e "\n${BOLD}Setting up database...${NC}"
npx prisma generate
npx prisma db push

# ---- build ----
echo -e "\n${BOLD}Building application...${NC}"
npm run build

# ---- pm2 ----
if ! command -v pm2 &>/dev/null; then
    echo -e "\n${BOLD}Installing PM2...${NC}"
    sudo npm install -g pm2
fi

pm2 stop auto-dp 2>/dev/null || true
pm2 start npm --name "auto-dp" -- run start
pm2 save
pm2 startup | grep "sudo" | bash 2>/dev/null || true

echo -e "\n${GREEN}${BOLD}============================================"
echo -e "  ✅ AutoDp installed successfully!"
echo -e "============================================${NC}"
echo -e "  Dashboard:  http://$SERVER_IP:3002"
echo -e "  Edit env:   nano $INSTALL_DIR/.env"
echo -e "  View logs:  pm2 logs auto-dp"
echo -e "  Restart:    pm2 restart auto-dp"
echo -e "${GREEN}============================================${NC}\n"
echo -e "${YELLOW}Next step: Configure your domain and Nginx reverse proxy.${NC}"
echo -e "See the README for full setup guide.\n"
