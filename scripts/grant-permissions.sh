#!/bin/bash

# This script must be run as root
if [ "$EUID" -ne 0 ]; then
  echo "Please run as root"
  exit
fi

echo "deployer ALL=(root) NOPASSWD: ALL" > /etc/sudoers.d/deployer-full
chmod 0440 /etc/sudoers.d/deployer-full
echo "Granted full sudo permissions to deployer user."
