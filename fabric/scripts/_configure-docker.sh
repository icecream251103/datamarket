#!/bin/bash
# Configure Docker daemon for WSL2 without systemd (cgroupfs + tmpdir fix)

mkdir -p /etc/docker
cat > /etc/docker/daemon.json << 'EOF'
{
  "exec-opts": ["native.cgroupdriver=cgroupfs"],
  "group": "docker",
  "storage-driver": "overlay2",
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "100m"
  }
}
EOF
echo "[✓] Docker daemon.json configured"
cat /etc/docker/daemon.json
