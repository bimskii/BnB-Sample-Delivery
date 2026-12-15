@echo off
title B^&B SAMPLE DELIVERY - Reset Data
cd /d "%~dp0"

rem --- Gunakan Node.js portable bila tersedia di lokasi default ---
if exist "C:\Users\bimsk\nodejs\node-v22.14.0-win-x64\node.exe" set PATH=C:\Users\bimsk\nodejs\node-v22.14.0-win-x64;%PATH%

echo ============================================
echo  B^&B SAMPLE DELIVERY - RESET DATA
echo  Kosongkan customer + pengiriman + log,
echo  nomor transaksi mulai dari 0001 lagi.
echo ============================================
echo.

rem --- Server harus mati dulu agar database tidak sedang dipakai ---
set "PID="
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /C:":3000 " ^| findstr "LISTENING"') do set "PID=%%a"
if not "%PID%"=="" (
    echo PERINGATAN: Server masih berjalan di port 3000 ^(PID %PID%^).
    echo.
    echo Jalankan MATIKAN-SERVER.bat terlebih dahulu,
    echo lalu jalankan RESET-DATA.bat lagi.
    echo.
    pause
    exit /b 1
)

node scripts\reset-data.js
echo.
pause
