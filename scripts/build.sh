#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT"

echo "======================================"
echo "       BUILDING NOCTURNA CORE"
echo "======================================"

if ! command -v em++ >/dev/null 2>&1; then
    SDK="$HOME/Development/tools/emsdk/emsdk_env.sh"

    if [[ -f "$SDK" ]]; then
        set +u
        source "$SDK"
        set -u
    else
        echo "Error: Emscripten not found."
        exit 1
    fi
fi

mkdir -p web/wasm

mapfile -t SOURCES < <(
    find core/src core/bindings \
        -type f \
        -name '*.cpp' \
        -print | sort
)

em++ \
    "${SOURCES[@]}" \
    -Icore/include \
    -Iexternal \
    -std=c++20 \
    -Wall \
    -Wextra \
    -O0 \
    -g \
    --bind \
    --no-entry \
    -sMODULARIZE=1 \
    -sEXPORT_ES6=1 \
    -sEXPORT_NAME=createNocturnaCore \
    -sENVIRONMENT=web \
    -sALLOW_MEMORY_GROWTH=1 \
    -sASSERTIONS=1 \
    -o web/wasm/nocturna.js

echo ""
echo "Build successful."
echo ""

ls -lh web/wasm

echo ""
