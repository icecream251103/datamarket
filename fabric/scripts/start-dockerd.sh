#!/bin/sh
nohup dockerd > /tmp/dockerd.log 2>&1 &
sleep 6
docker ps
echo "Docker running: $?"
