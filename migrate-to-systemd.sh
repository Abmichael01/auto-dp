#!/bin/bash
# Migration Helper: Stop PM2, Start Systemd Services

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}Migrating from PM2 to Systemd...${NC}"

# 1. Stop and disable all PM2 processes
if command -v pm2 &> /dev/null; then
    echo -e "${BLUE}Stopping all PM2 processes...${NC}"
    pm2 stop all || true
    pm2 delete all || true
    pm2 kill || true
    echo -e "${GREEN}✓ PM2 processes stopped${NC}"
fi

# 2. Update sudoers if needed
if [ -f "/etc/sudoers.d/deployer" ]; then
    echo -e "${BLUE}Updating sudoers...${NC}"
    cat > /etc/sudoers.d/deployer <<EOF
deployer ALL=(root) NOPASSWD: /usr/bin/systemctl reload nginx, /usr/bin/systemctl daemon-reload, /usr/bin/systemctl restart *, /usr/bin/systemctl stop *, /usr/bin/systemctl enable *, /usr/bin/systemctl disable *, /usr/bin/systemctl status *, /usr/bin/mv, /usr/bin/ln, /usr/bin/tee, /usr/bin/rm, /usr/bin/chown, /usr/bin/chmod, /usr/bin/certbot
EOF
    chmod 0440 /etc/sudoers.d/deployer
    echo -e "${GREEN}✓ Sudoers updated${NC}"
fi

# 3. Ensure auto-dp systemd service is enabled and running
echo -e "${BLUE}Starting auto-dp systemd service...${NC}"
systemctl daemon-reload
systemctl enable auto-dp
systemctl restart auto-dp

# 4. Check status
sleep 2
if systemctl is-active --quiet auto-dp; then
    echo -e "${GREEN}✅ Migration Complete! auto-dp is running via systemd.${NC}"
    systemctl status auto-dp --no-pager
else
    echo -e "${RED}⚠️  auto-dp service failed to start. Check logs:${NC}"
    echo "journalctl -u auto-dp -n 50"
    exit 1
fi

echo ""
echo -e "${GREEN}Migration successful!${NC}"
echo "Your apps will now use systemd services instead of PM2."
echo "Redeploy any existing apps to create their systemd services."
