@echo off
echo ==========================================
echo CAI DAT VA KHOI CHAY AI SPEC CHECKER (WINDOWS)
echo ==========================================
echo.
echo 1. Dang kiem tra Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    echo [Loi] Node.js chua duoc cai dat. Vui long tai va cai dat tu nodejs.org
    pause
    exit
)

echo 2. Dang cai dat cac thu vien (npm install)...
call npm install

echo 3. Dang khoi chay he thong...
call npm run dev
pause