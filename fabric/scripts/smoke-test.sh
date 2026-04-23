#!/bin/bash
# smoke-test.sh — Run smoke tests for Week 1
set -e

export PATH="/mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/fabric-samples/bin:/usr/local/go/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export FABRIC_CFG_PATH="/mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/fabric-samples/config/"

TEST_NETWORK="/mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/fabric-samples/test-network"
ORDER_TLS="${TEST_NETWORK}/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
ORG1_PEER_TLS="${TEST_NETWORK}/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
ORG2_PEER_TLS="${TEST_NETWORK}/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"

COMMON_ORDERER="-o localhost:7050 --ordererTLSHostnameOverride orderer.example.com --tls --cafile ${ORDER_TLS}"
ENDORSE_FLAGS="--peerAddresses localhost:7051 --tlsRootCertFiles ${ORG1_PEER_TLS} --peerAddresses localhost:9051 --tlsRootCertFiles ${ORG2_PEER_TLS}"

invoke_as() {
  local ORG=$1; shift
  export CORE_PEER_TLS_ENABLED=true
  export CORE_PEER_LOCALMSPID="Org${ORG}MSP"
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
  peer "$@"
}

CHAN="pppchannel"
CC="marketplace"

echo ""
echo "=== Test A: CreateDataset (Org2=Provider) ==="
invoke_as 2 chaincode invoke $COMMON_ORDERER -C $CHAN -n $CC $ENDORSE_FLAGS \
  -c '{"function":"CreateDataset","Args":["SMOKE001","Smoke Test Dataset","credit_scoring","Sample financial dataset for testing","500","sha256:abc123","csv","offchain-data/smoke.csv","Org2 Provider","1024"]}' \
  --waitForEvent 2>&1 | tail -3
echo ""
sleep 3

echo "=== Test B: QueryPendingDatasets (Org1=Regulator) ==="
invoke_as 1 chaincode query -C $CHAN -n $CC \
  -c '{"function":"QueryPendingDatasets","Args":[]}' 2>&1
echo ""

echo "=== Test C: ApproveDataset (Org1=Regulator) ==="
invoke_as 1 chaincode invoke $COMMON_ORDERER -C $CHAN -n $CC $ENDORSE_FLAGS \
  -c '{"function":"ApproveDataset","Args":["SMOKE001"]}' \
  --waitForEvent 2>&1 | tail -3
echo ""
sleep 3

echo "=== Test D: BuyDataset (Org3=Buyer) ==="
invoke_as 3 chaincode invoke $COMMON_ORDERER -C $CHAN -n $CC $ENDORSE_FLAGS \
  -c '{"function":"BuyDataset","Args":["ORD001","SMOKE001","Org3 Buyer"]}' \
  --waitForEvent 2>&1 | tail -3
echo ""
sleep 3

echo "=== Test E: GetHistory (Org1=Regulator) ==="
invoke_as 1 chaincode query -C $CHAN -n $CC \
  -c '{"function":"GetHistory","Args":["SMOKE001"]}' 2>&1
echo ""

echo "========================================="
echo " WEEK 1 HOAN TAT!"
echo "========================================="
echo ""
echo "Fabric network endpoints:"
echo "  Org1 Regulator : localhost:7051"
echo "  Org2 Provider  : localhost:9051"
echo "  Org3 Buyer     : localhost:11051"
echo "  Orderer        : localhost:7050"
echo "  CouchDB UI     : http://localhost:5984/_utils  (admin / adminpw)"
