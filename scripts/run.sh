#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT"

PORT="${PORT:-8080}"
HOST="${HOST:-127.0.0.1}"

echo "======================================"
echo "        STARTING NOCTURNA"
echo "======================================"

if [[ ! -f web/wasm/nocturna.wasm || ! -f web/wasm/nocturna.js ]]; then
    echo "WASM not found. Building..."
    ./scripts/build.sh
fi

echo ""
echo "Local URL: http://127.0.0.1:$PORT"
echo ""
echo "Press CTRL+C to stop."
echo ""

python3 -m http.server "$PORT" \
    --bind "$HOST" \
    --directory web
