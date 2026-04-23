#!/bin/bash
export PATH="/usr/local/go/bin:$PATH"
NETWORK_DIR="/mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/fabric-samples/test-network"
CHAINCODE_DIR="/mnt/c/Users/GIGABYTE/Desktop/data-market/chaincode/marketplace"

cd "$NETWORK_DIR"
./network.sh deployCC \
  -c pppchannel \
  -ccn marketplace \
  -ccp "$CHAINCODE_DIR" \
  -ccl go \
  -ccv 1.0 \
  -ccs 1 \
  -ccep "AND('Org1MSP.peer','Org2MSP.peer')"

echo "deployCC exit: $?"
