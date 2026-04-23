#!/bin/bash
# network-down.sh — Dừng và dọn dẹp toàn bộ Fabric network
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FABRIC_SAMPLES="${SCRIPT_DIR}/../fabric-samples"
TEST_NETWORK="${FABRIC_SAMPLES}/test-network"

echo "Dừng network và xóa container/volume..."
cd "${TEST_NETWORK}"
./network.sh down

echo "✅ Network đã dừng sạch."
