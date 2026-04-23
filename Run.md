Terminal 1 — Khởi động Fabric (WSL2):
wsl -d Ubuntu --user root -- bash -c "cat /mnt/c/Users/GIGABYTE/Desktop/data-market/fabric/scripts/keep-fabric-alive.sh | bash"

Terminal 2 — Khởi động ứng dụng:
npm run dev