#!/bin/bash
# keep-fabric-alive.sh — Start Docker + Fabric and keep session alive
set -e

echo "[1] Starting Docker daemon..."
dockerd > /tmp/dockerd.log 2>&1 &

echo "[2] Waiting for Docker..."
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  sleep 1
  if docker info > /dev/null 2>&1; then
    echo "    Docker ready after ${i}s"
    break
  fi
  if [ "$i" -eq 15 ]; then
    echo "    Docker failed to start"
    exit 1
  fi
done

echo "[3] Starting Fabric containers..."
docker start orderer.example.com couchdb0 couchdb1 couchdb4 peer0.org1.example.com peer0.org2.example.com peer0.org3.example.com
sleep 3

echo "[4] Container status:"
docker ps --format '  {{.Names}}: {{.Status}}'

echo ""
echo "[5] Keeping session alive (Ctrl+C to stop)..."
sleep infinity
