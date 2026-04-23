#!/bin/bash
# Start and verify Docker via systemd in WSL2
systemctl enable docker 2>&1 || true
systemctl start docker 2>&1
sleep 3
systemctl status docker --no-pager -l
docker --version
docker ps
echo "Docker working: $?"
