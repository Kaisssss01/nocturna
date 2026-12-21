#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT"

HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-8080}"

clear

printf '\033[38;5;179m'

cat <<'BANNER'

     ============================================

                А Р Х И В   Л И Ч Н О С Т Е Й

                     DEVELOPMENT BUILD

     ============================================

BANNER

printf '\033[0m'

echo "Version: 0.1.0"
echo ""
echo "URL: http://127.0.0.1:$PORT"
echo ""
echo "Press CTRL+C to stop."
echo ""

python3 -m http.server "$PORT" \
    --bind "$HOST" \
    --directory web
