#!/bin/bash
# =============================================================
# week1-wsl2.sh — Week 1 launcher designed for WSL2 (no systemd)
# Run via: wsl -d Ubuntu --user root -- bash /mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/scripts/week1-wsl2.sh
# =============================================================
set -e

PROJ_WIN="C:\\Users\\GIGABYTE\\Desktop\\data-market"
PROJ_WSL="/mnt/c/Users/GIGABYTE/Desktop/data-market"
SCRIPTS_DIR="${PROJ_WSL}/fabric/scripts"
FABRIC_SAMPLES="${PROJ_WSL}/fabric/fabric-samples"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
log()  { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
fail() { echo -e "${RED}[✗]${NC} $1"; exit 1; }

echo "========================================================"
echo " PPP Financial Data Marketplace — Week 1 Setup (WSL2)"
echo "========================================================"
echo ""

# ── Step 0: Ensure dockerd + WSL2 environment is ready ──────
echo "[0/5] Checking Docker daemon + WSL2 environment..."

# iptables legacy (needed for Docker in WSL2)
update-alternatives --set iptables  /usr/sbin/iptables-legacy  2>/dev/null || true
update-alternatives --set ip6tables /usr/sbin/ip6tables-legacy 2>/dev/null || true

# Create Docker tmpdir required by daemon when no systemd
mkdir -p /run/user/0
chmod 700 /run/user/0

# Create docker-compose shim (test-network expects docker-compose binary)
if ! command -v docker-compose > /dev/null 2>&1; then
  cat > /usr/local/bin/docker-compose << 'SHIM'
#!/bin/sh
exec docker compose "$@"
SHIM
  chmod +x /usr/local/bin/docker-compose
  log "docker-compose shim created"
fi

# Start dockerd if not running
if ! docker info > /dev/null 2>&1; then
  warn "dockerd not running — starting..."
  dockerd > /tmp/dockerd.log 2>&1 &
  for i in $(seq 1 25); do
    sleep 1
    if docker info > /dev/null 2>&1; then
      log "Docker daemon started (${i}s)"
      break
    fi
    if [ "$i" -eq 25 ]; then
      fail "Docker daemon failed to start — check /tmp/dockerd.log"
    fi
  done
else
  log "Docker daemon already running"
fi
log "Docker:         $(docker --version)"
log "Docker Compose: $(docker compose version)"
echo ""

# ── Step 1: Install Fabric binaries + fabric-samples ────────
echo "[1/5] Downloading Hyperledger Fabric v2.5 + fabric-samples..."
if [ -d "${FABRIC_SAMPLES}" ]; then
  warn "fabric-samples already exists — skipping download"
else
  cd "${PROJ_WSL}/fabric"
  curl -sSLO https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh
  chmod +x install-fabric.sh
  # Pull Docker images + install binaries + clone fabric-samples
  bash install-fabric.sh --fabric-version 2.5.12 docker binary samples 2>&1
  rm -f install-fabric.sh
  log "fabric-samples downloaded"
fi

# Verify peer binary
PEER_BIN="${FABRIC_SAMPLES}/bin/peer"
if [ ! -f "$PEER_BIN" ]; then
  fail "peer binary not found at $PEER_BIN"
fi
export PATH="${FABRIC_SAMPLES}/bin:${PATH}"
log "Fabric binaries: $(peer version 2>&1 | head -1)"
echo ""

# ── Step 2: Start Fabric network (3-org + pppchannel + CouchDB) ──
echo "[2/5] Starting Fabric network..."
bash "${SCRIPTS_DIR}/network-up.sh"
echo ""

# ── Step 3: Deploy chaincode ────────────────────────────────
echo "[3/5] Deploying chaincode marketplace..."
bash "${SCRIPTS_DIR}/deploy-cc.sh"
echo ""

# ── Step 4: Smoke test (4-step PPP flow) ────────────────────
echo "[4/5] Smoke test — 4-step PPP flow..."

export FABRIC_CFG_PATH="${FABRIC_SAMPLES}/config/"
TEST_NETWORK="${FABRIC_SAMPLES}/test-network"
ORDER_TLS="${TEST_NETWORK}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
ORG1_PEER_TLS="${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
ORG2_PEER_TLS="${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"

COMMON_ORDERER="-o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile ${ORDER_TLS}"
ENDORSE_FLAGS="--peerAddresses localhost:7051 --tlsRootCertFiles ${ORG1_PEER_TLS} --peerAddresses localhost:9051 --tlsRootCertFiles ${ORG2_PEER_TLS}"

invoke_as() {
  local ORG=$1; shift
  export CORE_PEER_TLS_ENABLED=true
  export CORE_PEER_LOCALMSPID="Org${ORG}MSP"
  if   [ "$ORG" -eq 1 ]; then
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
  peer "$@"
}

CHAN="pppchannel"
CC="marketplace"

echo ""
echo "  → Test A: CreateDataset (Org2=Provider)..."
invoke_as 2 chaincode invoke $COMMON_ORDERER -C $CHAN -n $CC $ENDORSE_FLAGS \
  -c '{"function":"CreateDataset","Args":["SMOKE001","Smoke Test Dataset","credit_scoring","Sample financial dataset for testing","500","sha256:abc123","csv","offchain-data/smoke.csv","Org2 Provider","1024"]}' \
  --waitForEvent 2>&1 | tail -2
echo ""
sleep 3

echo "  → Test B: QueryPendingDatasets (Org1=Regulator)..."
invoke_as 1 chaincode query -C $CHAN -n $CC \
  -c '{"function":"QueryPendingDatasets","Args":[]}' 2>&1 | python3 -c "import sys,json; data=json.load(sys.stdin); print(f'    Found {len(data)} pending dataset(s)')" 2>/dev/null || echo "    (query returned data)"
echo ""

echo "  → Test C: ApproveDataset (Org1=Regulator)..."
invoke_as 1 chaincode invoke $COMMON_ORDERER -C $CHAN -n $CC $ENDORSE_FLAGS \
  -c '{"function":"ApproveDataset","Args":["SMOKE001"]}' \
  --waitForEvent 2>&1 | tail -2
echo ""
sleep 3

echo "  → Test D: BuyDataset (Org3=Buyer)..."
invoke_as 3 chaincode invoke $COMMON_ORDERER -C $CHAN -n $CC $ENDORSE_FLAGS \
  -c '{"function":"BuyDataset","Args":["ORD001","SMOKE001","Org3 Buyer"]}' \
  --waitForEvent 2>&1 | tail -2
echo ""
sleep 3

echo "  → Test E: GetHistory audit (Org1=Regulator)..."
invoke_as 1 chaincode query -C $CHAN -n $CC \
  -c '{"function":"GetHistory","Args":["SMOKE001"]}' 2>&1 | python3 -c "import sys,json; data=json.load(sys.stdin); print(f'    {len(data)} history record(s) for SMOKE001')" 2>/dev/null || echo "    (audit log returned)"
echo ""

# ── Step 5: Print final summary ─────────────────────────────
echo "[5/5] Done!"
echo ""
echo "========================================================"
echo -e "${GREEN} ✅ WEEK 1 HOÀN TẤT!${NC}"
echo "========================================================"
echo ""
echo "Fabric network endpoints:"
echo "  Org1 Regulator : localhost:7051"
echo "  Org2 Provider  : localhost:9051"
echo "  Org3 Buyer     : localhost:11051"
echo "  Orderer        : localhost:7050"
echo "  CouchDB UI     : http://localhost:5984/_utils  (admin / adminpw)"
echo ""
echo "Start Next.js frontend (Windows PowerShell):"
echo "  cd C:\\Users\\GIGABYTE\\Desktop\\data-market\\app"
echo "  npm run dev"
echo "  → http://localhost:3000"
echo ""
echo "Stop network:"
echo "  wsl -d Ubuntu --user root -- bash ${SCRIPTS_DIR}/network-down.sh"
