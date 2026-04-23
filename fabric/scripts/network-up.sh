#!/bin/bash
# =============================================================
# network-up.sh — Khởi động Fabric network 3-org + pppchannel
# Assumption: fabric-samples đã clone vào ../fabric-samples/
# =============================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FABRIC_SAMPLES="${SCRIPT_DIR}/../fabric-samples"
TEST_NETWORK="${FABRIC_SAMPLES}/test-network"

echo "============================================="
echo " PPP Financial Data Marketplace — Network Up"
echo "============================================="

# Step 1: Dọn dẹp nếu có network cũ
echo "[1/4] Dọn dẹp network cũ..."
cd "${TEST_NETWORK}"
./network.sh down

# Step 2: Khởi động network 2-org + tạo channel pppchannel + CouchDB
echo "[2/4] Khởi động network + tạo channel pppchannel (CouchDB)..."
./network.sh up createChannel -c pppchannel -s couchdb

# Step 3: Thêm Org3 (Buyer) vào channel
echo "[3/4] Thêm Org3 vào channel pppchannel..."
cd "${TEST_NETWORK}/addOrg3"
./addOrg3.sh up -c pppchannel -s couchdb

echo "[4/4] Network sẵn sàng!"
echo ""
echo "Peer endpoints:"
echo "  Org1 (Regulator): localhost:7051"
echo "  Org2 (Provider):  localhost:9051"
echo "  Org3 (Buyer):     localhost:11051"
echo ""
echo "CouchDB Fauxton: http://localhost:5984/_utils"
echo "  User: admin | Pass: adminpw"
echo ""
echo "Bước tiếp theo: ./deploy-cc.sh"
