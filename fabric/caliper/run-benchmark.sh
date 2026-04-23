#!/bin/bash
# =============================================================
# run-benchmark.sh — Chạy Hyperledger Caliper benchmark
# Prerequisites:
#   - Network đang up (./fabric/scripts/network-up.sh đã chạy)
#   - Chaincode marketplace đã deployed
#   - Dataset FIN001 đang ở trạng thái AVAILABLE
# =============================================================
set -e

CALIPER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "==========================================="
echo " PPP Marketplace — Caliper Benchmark Suite"
echo "==========================================="

# Cài Caliper nếu chưa có
if ! command -v npx &> /dev/null; then
  echo "Lỗi: Cần cài Node.js và npm trước"
  exit 1
fi

if [ ! -d "node_modules/@hyperledger/caliper-cli" ]; then
  echo "Cài Caliper CLI..."
  npm install --only=prod @hyperledger/caliper-cli
  echo "Bind Caliper với Fabric 2.4..."
  npx caliper bind --caliper-bind-sut fabric:2.4
fi

# Benchmark 1: BuyDataset stress test
echo ""
echo "[1/2] Chạy BuyDataset Stress Test..."
npx caliper launch manager \
  --caliper-workspace "${CALIPER_DIR}" \
  --caliper-networkconfig networks/fabric-network.yaml \
  --caliper-benchconfig benchmarks/buy-dataset.yaml \
  --caliper-flow-only-test \
  --caliper-report-path "reports/buy-dataset-report.html"

echo "Kết quả BuyDataset: reports/buy-dataset-report.html"

# Benchmark 2: Query throughput
echo ""
echo "[2/2] Chạy QueryDatasetsAvailable Throughput Test..."
npx caliper launch manager \
  --caliper-workspace "${CALIPER_DIR}" \
  --caliper-networkconfig networks/fabric-network.yaml \
  --caliper-benchconfig benchmarks/query-available.yaml \
  --caliper-flow-only-test \
  --caliper-report-path "reports/query-available-report.html"

echo "Kết quả Query: reports/query-available-report.html"
echo ""
echo "✅ Benchmark hoàn tất! Xem file HTML để lấy số liệu."
