#!/bin/bash
# Fix Docker environment for Fabric test-network in WSL2

# Fix 1: Create docker-compose v1 shim (test-network uses docker-compose binary)
cat > /usr/local/bin/docker-compose << 'SHIM'
#!/bin/sh
exec docker compose "$@"
SHIM
chmod +x /usr/local/bin/docker-compose
echo "[✓] docker-compose shim created: $(docker-compose version)"

# Fix 2: Create /run/user/0 (Docker tmpdir)
mkdir -p /run/user/0
chmod 700 /run/user/0
echo "[✓] /run/user/0 created"

# Fix 3: Verify Docker daemon still running
if ! docker info > /dev/null 2>&1; then
  echo "[!] dockerd not running, restarting..."
  dockerd > /tmp/dockerd.log 2>&1 &
  for i in $(seq 1 20); do
    sleep 1
    docker info > /dev/null 2>&1 && break
  done
fi
echo "[✓] Docker: $(docker --version)"
echo "[✓] Docker Compose: $(docker compose version)"
echo ""
echo "All fixes applied — ready for network-up.sh"
