#!/bin/bash
# =============================================================
# deploy-cc.sh — Deploy chaincode marketplace (Go) lên pppchannel
# Với endorsement policy AND(Org1MSP.peer, Org2MSP.peer)
# =============================================================
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FABRIC_SAMPLES="${SCRIPT_DIR}/../fabric-samples"
TEST_NETWORK="${FABRIC_SAMPLES}/test-network"
CC_SRC="${SCRIPT_DIR}/../../chaincode/marketplace"

CHANNEL_NAME="pppchannel"
CC_NAME="marketplace"
CC_LANGUAGE="go"
CC_VERSION="1.0"
CC_SEQUENCE="1"

# Endorsement policy: Regulator (Org1) + Provider (Org2) phải ký
# Thể hiện cơ chế PPP governance
CC_POLICY="AND('Org1MSP.peer','Org2MSP.peer')"

echo "================================================="
echo " Deploy Chaincode: ${CC_NAME} v${CC_VERSION}"
echo " Channel:          ${CHANNEL_NAME}"
echo " Policy:           ${CC_POLICY}"
echo "================================================="

cd "${TEST_NETWORK}"

./network.sh deployCC \
  -c "${CHANNEL_NAME}" \
  -ccn "${CC_NAME}" \
  -ccp "${CC_SRC}" \
  -ccl "${CC_LANGUAGE}" \
  -ccv "${CC_VERSION}" \
  -ccs "${CC_SEQUENCE}" \
  -ccep "${CC_POLICY}"

echo ""
echo "Chaincode '${CC_NAME}' deployed thành công!"
echo "Test invoke:"
echo "  peer chaincode invoke -C ${CHANNEL_NAME} -n ${CC_NAME} -c '{\"function\":\"InitLedger\",\"Args\":[]}'"
