#!/bin/sh
# Start Docker daemon in background for WSL2 without systemd
echo "[1/3] Starting Docker daemon..."
dockerd > /tmp/dockerd.log 2>&1 &
DOCKER_PID=$!
echo "dockerd PID: $DOCKER_PID"

echo "[2/3] Waiting for socket..."
for i in $(seq 1 15); do
  if [ -S /var/run/docker.sock ]; then
    echo "Docker socket ready (${i}s)"
    break
  fi
  sleep 1
done

echo "[3/3] Testing Docker..."
docker ps
echo "Exit: $?"
