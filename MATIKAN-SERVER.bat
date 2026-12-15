@echo off
title B^&B SAMPLE DELIVERY - Matikan Server
cd /d "%~dp0"

echo ============================================
echo  B^&B SAMPLE DELIVERY - MATIKAN SERVER
echo  Menghentikan aplikasi yang berjalan di port 3000
echo ============================================
echo.

set "PID="
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /C:":3000 " ^| findstr "LISTENING"') do set "PID=%%a"

if "%PID%"=="" (
    echo Tidak ada server yang berjalan di port 3000.
) else (
    echo Server ditemukan ^(PID %PID%^), sedang dihentikan...
    taskkill /F /PID %PID% /T >nul 2>&1
    echo Server telah dimatikan.
)

echo.
echo Catatan: setelah server dimatikan, aplikasi tidak dapat diakses
echo sampai Anda menjalankan MULAI-SERVER.bat lagi.
echo.
pause
