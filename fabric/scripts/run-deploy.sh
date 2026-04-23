#!/bin/bash
# Wrapper to set Go in PATH and run deploy-cc.sh
export PATH="/usr/local/go/bin:${PATH}"
export GOPATH="/root/go"
exec bash /mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/scripts/deploy-cc.sh
