#!/bin/bash
# Wrapper to set Go in PATH and run week1-wsl2.sh
export PATH="/usr/local/go/bin:${PATH}"
export GOPATH="/root/go"
exec bash /mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/scripts/week1-wsl2.sh
