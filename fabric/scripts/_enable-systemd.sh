#!/bin/bash
# Enable systemd in Ubuntu WSL2
printf '[boot]\nsystemd=true\n' > /etc/wsl.conf
cat /etc/wsl.conf
echo "Systemd enabled. WSL2 restart required."
