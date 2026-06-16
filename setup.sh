#!/bin/bash
echo "=========================================="
echo "CAI DAT VA KHOI CHAY AI SPEC CHECKER (DEBIAN)"
echo "=========================================="

# Kiem tra Node.js
if ! command -v node &> /dev/null
then
    echo "[Loi] Node.js chua duoc cai dat. Vui long chay: sudo apt install nodejs npm"
    exit 1
fi

echo "1. Dang cai dat cac thu vien (npm install)..."
npm install

echo "2. Dang khoi chay he thong..."
npm run dev