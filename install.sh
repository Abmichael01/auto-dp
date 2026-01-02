#!/bin/bash

# Project Stefan - VPS Bootstrap Script
# This script prepares a fresh Ubuntu server for the Stefan PaaS.
# Run as root.

set -e

GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}>>> Starting Project Stefan Setup...${NC}"

# 1. Update System
echo -e "${GREEN}>>> Updating system packages...${NC}"
apt-get update && apt-get upgrade -y

# 2. Create User 'deployer'
if id "deployer" &>/dev/null; then
    echo "User 'deployer' already exists."
else
    echo -e "${GREEN}>>> Creating user 'deployer'...${NC}"
    adduser --disabled-password --gecos "" deployer
    usermod -aG sudo deployer
fi

# 3. Install Dependencies
echo -e "${GREEN}>>> Installing dependencies...${NC}"
# Install basic tools
apt-get install -y curl git ufw nginx python3 build-essential sqlite3

# Install Node.js (Latest LTS)
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_lts.x | bash -
    apt-get install -y nodejs
fi

# Install PM2 and pnpm globally
npm install -g pm2 pnpm

# 4. Configure Firewall (UFW)
echo -e "${GREEN}>>> Configuring UFW Firewall...${NC}"
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 'Nginx Full'
ufw allow 3000/tcp # Dashboard Port
# Enable UFW (non-interactive)
ufw --force enable

# 5. Nginx Setup
echo -e "${GREEN}>>> Configuring Nginx permissions...${NC}"
# Allow deployer to manage nginx configs without password
echo "deployer ALL=(root) NOPASSWD: /usr/sbin/service nginx reload" >> /etc/sudoers.d/deployer-nginx
echo "deployer ALL=(root) NOPASSWD: /usr/bin/tee /etc/nginx/sites-available/*" >> /etc/sudoers.d/deployer-nginx
echo "deployer ALL=(root) NOPASSWD: /usr/bin/ln -s /etc/nginx/sites-available/* /etc/nginx/sites-enabled/*" >> /etc/sudoers.d/deployer-nginx

# 6. Scaffold Directory
echo -e "${GREEN}>>> Setting up directory structure...${NC}"
mkdir -p /srv
chown -R deployer:deployer /srv
chmod 775 /srv

echo -e "${GREEN}>>> Setup Complete!${NC}"
echo -e "${GREEN}>>> You can now deploy the dashboard to /srv/auto-dp${NC}"
