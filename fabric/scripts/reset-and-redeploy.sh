#!/bin/bash
# reset-and-redeploy.sh — Xóa toàn bộ blockchain state, deploy lại từ đầu
export PATH="/usr/local/go/bin:$PATH"

SCRIPTS_DIR="/mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/scripts"
NETWORK_DIR="/mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/fabric-samples/test-network"
CHAINCODE_DIR="/mnt/c/Users/GIGABYTE/Desktop/data-market/chaincode/marketplace"

echo "============================================"
echo " RESET — Xóa dữ liệu mock, deploy lại"
echo "============================================"

echo ""
echo "[1] Khởi động Docker daemon..."
dockerd > /tmp/dockerd.log 2>&1 &
for i in 1 2 3 4 5 6 7 8 9 10; do
  sleep 1
  docker info > /dev/null 2>&1 && echo "    Docker sẵn sàng" && break
done

echo ""
echo "[2] Chuẩn bị chaincode Go..."
cd "$CHAINCODE_DIR" && go mod tidy && echo "    go mod tidy OK"

echo ""
echo "[3] Down network cũ (xóa hết dữ liệu)..."
cd "$NETWORK_DIR" && ./network.sh down && echo "    Network đã dọn sạch"

echo ""
echo "[4] Khởi động network 2-org + channel pppchannel..."
./network.sh up createChannel -c pppchannel -ca -s couchdb

echo ""
echo "[5] Thêm Org3 (Buyer) vào channel..."
cd "$NETWORK_DIR/addOrg3" && ./addOrg3.sh up -c pppchannel -s couchdb

echo ""
echo "[6] Deploy chaincode marketplace..."
cd "$NETWORK_DIR"
./network.sh deployCC \
  -c pppchannel \
  -ccn marketplace \
  -ccp "$CHAINCODE_DIR" \
  -ccl go \
  -ccv 1.0 \
  -ccs 1 \
  -ccep "AND('Org1MSP.peer','Org2MSP.peer')"

echo ""
echo "============================================"
echo " XONG! Blockchain sạch, chaincode deployed."
echo "  Peers: 7051 (Org1) | 9051 (Org2) | 11051 (Org3)"
echo "============================================"
echo ""
echo "Giữ session..."
sleep infinity
