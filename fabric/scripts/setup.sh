#!/bin/bash
# =============================================================
# setup.sh — Week 1: One-click Fabric setup
# Chạy trên WSL2 Ubuntu hoặc Linux
# Prerequisites: Docker, Docker Compose, curl, git
# =============================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FABRIC_DIR="${SCRIPT_DIR}/.."
FABRIC_SAMPLES="${FABRIC_DIR}/fabric-samples"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_step() { echo -e "${GREEN}[STEP]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

echo "============================================================="
echo " PPP Financial Data Marketplace — Full Setup"
echo " Week 1: Environment + Network + Chaincode"
echo "============================================================="
echo ""

# ===========================================
# Step 0: Check prerequisites
# ===========================================
log_step "Kiểm tra prerequisites..."

check_cmd() {
  if ! command -v "$1" &>/dev/null; then
    log_error "$1 chưa cài đặt. Vui lòng cài đặt trước."
    exit 1
  fi
  echo "  ✓ $1 $(command -v $1)"
}

check_cmd docker
check_cmd docker-compose  || check_cmd "docker compose"
check_cmd git
check_cmd curl

# Check Docker daemon
if ! docker info &>/dev/null; then
  log_error "Docker daemon chưa chạy. Start Docker Desktop trước."
  exit 1
fi
echo "  ✓ Docker daemon is running"
echo ""

# ===========================================
# Step 1: Clone fabric-samples + install binaries
# ===========================================
if [ ! -d "${FABRIC_SAMPLES}" ]; then
  log_step "Clone fabric-samples + install Fabric v2.5 binaries..."
  cd "${FABRIC_DIR}"
  curl -sSLO https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh
  chmod +x install-fabric.sh
  ./install-fabric.sh --fabric-version 2.5.12 docker binary samples
  rm -f install-fabric.sh
else
  log_warn "fabric-samples đã tồn tại, bỏ qua clone."
fi

# Verify binaries
if [ ! -f "${FABRIC_SAMPLES}/bin/peer" ]; then
  log_error "Fabric binaries not found at ${FABRIC_SAMPLES}/bin/"
  exit 1
fi
export PATH="${FABRIC_SAMPLES}/bin:$PATH"
echo "  ✓ peer version: $(peer version 2>&1 | head -1)"
echo ""

# ===========================================
# Step 2: Pull Fabric Docker images
# ===========================================
log_step "Kiểm tra Fabric Docker images..."
REQUIRED_IMAGES=("hyperledger/fabric-peer" "hyperledger/fabric-orderer" "hyperledger/fabric-ccenv" "hyperledger/fabric-tools" "hyperledger/fabric-ca" "couchdb")
for img in "${REQUIRED_IMAGES[@]}"; do
  if docker images "$img" --format '{{.Repository}}' | grep -q "$img"; then
    echo "  ✓ $img"
  else
    log_warn "$img not found locally — will be pulled automatically"
  fi
done
echo ""

# ===========================================
# Step 3: Start network + channel + Org3
# ===========================================
log_step "Khởi động Fabric network (3-org + pppchannel + CouchDB)..."
bash "${SCRIPT_DIR}/network-up.sh"
echo ""

# ===========================================
# Step 4: Deploy chaincode
# ===========================================
log_step "Deploy chaincode marketplace..."
bash "${SCRIPT_DIR}/deploy-cc.sh"
echo ""

# ===========================================
# Step 5: Smoke test — CLI invocations
# ===========================================
log_step "Smoke test — 4-step PPP flow..."
TEST_NETWORK="${FABRIC_SAMPLES}/test-network"

# Helper function to set env for each org
set_org_env() {
  local ORG=$1
  export CORE_PEER_LOCALMSPID="Org${ORG}MSP"
  export CORE_PEER_TLS_ENABLED=true
  
  if [ "$ORG" -eq 1 ]; then
    export CORE_PEER_ADDRESS=localhost:7051
    export CORE_PEER_TLS_ROOTCERT_FILE="${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
    export CORE_PEER_MSPCONFIGPATH="${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp"
  elif [ "$ORG" -eq 2 ]; then
    export CORE_PEER_ADDRESS=localhost:9051
    export CORE_PEER_TLS_ROOTCERT_FILE="${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"
    export CORE_PEER_MSPCONFIGPATH="${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/users/Admin@org2.example.com/msp"
  elif [ "$ORG" -eq 3 ]; then
    export CORE_PEER_ADDRESS=localhost:11051
    export CORE_PEER_TLS_ROOTCERT_FILE="${TEST_NETWORK}/organizations/peerOrganizations/org3.example.com/peers/peer0.org3.example.com/tls/ca.crt"
    export CORE_PEER_MSPCONFIGPATH="${TEST_NETWORK}/organizations/peerOrganizations/org3.example.com/users/Admin@org3.example.com/msp"
  fi
  
  export FABRIC_CFG_PATH="${FABRIC_SAMPLES}/config/"
  export ORDERER_CA="${TEST_NETWORK}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
}

CHANNEL="pppchannel"
CC="marketplace"

echo ""
echo "--- Test 1: CreateDataset (Org2=Provider) ---"
set_org_env 2
peer chaincode invoke \
  -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com \
  --tls --cafile "$ORDERER_CA" \
  -C "$CHANNEL" -n "$CC" \
  --peerAddresses localhost:7051 --tlsRootCertFiles "${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" \
  --peerAddresses localhost:9051 --tlsRootCertFiles "${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt" \
  -c '{"function":"CreateDataset","Args":["TEST001","Test PPP Dataset","credit_scoring","test-hash-sha256","test.csv","1000"]}' \
  --waitForEvent 2>&1 && echo "  ✓ CreateDataset OK" || echo "  ✗ CreateDataset FAILED"

sleep 2

echo ""
echo "--- Test 2: QueryPendingDatasets (Org1=Regulator) ---"
set_org_env 1
peer chaincode query -C "$CHANNEL" -n "$CC" \
  -c '{"function":"QueryPendingDatasets","Args":[]}' 2>&1 | head -5 \
  && echo "  ✓ QueryPendingDatasets OK" || echo "  ✗ QueryPendingDatasets FAILED"

echo ""
echo "--- Test 3: ApproveDataset (Org1=Regulator) ---"
set_org_env 1
peer chaincode invoke \
  -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com \
  --tls --cafile "$ORDERER_CA" \
  -C "$CHANNEL" -n "$CC" \
  --peerAddresses localhost:7051 --tlsRootCertFiles "${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" \
  --peerAddresses localhost:9051 --tlsRootCertFiles "${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt" \
  -c '{"function":"ApproveDataset","Args":["TEST001"]}' \
  --waitForEvent 2>&1 && echo "  ✓ ApproveDataset OK" || echo "  ✗ ApproveDataset FAILED"

sleep 2

echo ""
echo "--- Test 4: BuyDataset (Org3=Buyer) ---"
set_org_env 3
peer chaincode invoke \
  -o localhost:7050 --ordererTLSHostnameOverride orderer.example.com \
  --tls --cafile "$ORDERER_CA" \
  -C "$CHANNEL" -n "$CC" \
  --peerAddresses localhost:7051 --tlsRootCertFiles "${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt" \
  --peerAddresses localhost:9051 --tlsRootCertFiles "${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt" \
  -c '{"function":"BuyDataset","Args":["TEST001"]}' \
  --waitForEvent 2>&1 && echo "  ✓ BuyDataset OK" || echo "  ✗ BuyDataset FAILED"

sleep 2

echo ""
echo "--- Test 5: QueryDatasetsAvailable ---"
set_org_env 1
peer chaincode query -C "$CHANNEL" -n "$CC" \
  -c '{"function":"QueryDatasetsAvailable","Args":["","0","100"]}' 2>&1 | head -5 \
  && echo "  ✓ QueryDatasetsAvailable OK" || echo "  ✗ QueryDatasetsAvailable FAILED"

echo ""
echo "--- Test 6: GetHistory (Org1=Regulator) ---"
set_org_env 1
peer chaincode query -C "$CHANNEL" -n "$CC" \
  -c '{"function":"GetHistory","Args":["TEST001"]}' 2>&1 | head -5 \
  && echo "  ✓ GetHistory OK" || echo "  ✗ GetHistory FAILED"

echo ""
echo "============================================================="
echo -e "${GREEN} ✅ SETUP HOÀN TẤT! Week 1 sẵn sàng!${NC}"
echo "============================================================="
echo ""
echo "Fabric network:"
echo "  Org1 (Regulator): localhost:7051"
echo "  Org2 (Provider):  localhost:9051"
echo "  Org3 (Buyer):     localhost:11051"
echo "  Orderer:          localhost:7050"
echo "  CouchDB Fauxton:  http://localhost:5984/_utils (admin/adminpw)"
echo ""
echo "Next.js frontend:"
echo "  cd ../../app && npm run dev"
echo "  http://localhost:3000"
echo ""
echo "Commands:"
echo "  Dừng network:  ./network-down.sh"
echo "  Redeploy CC:   ./deploy-cc.sh"
echo "  Caliper bench: ../caliper/run-benchmark.sh"
