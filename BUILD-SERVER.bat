@echo off
title B^&B SAMPLE DELIVERY - Build Produksi (jalankan sekali)
cd /d "%~dp0"

rem --- Gunakan Node.js portable bila tersedia di lokasi default ---
if exist "C:\Users\bimsk\nodejs\node-v22.14.0-win-x64\node.exe" set PATH=C:\Users\bimsk\nodejs\node-v22.14.0-win-x64;%PATH%

echo ============================================
echo  B^&B SAMPLE DELIVERY - BUILD PRODUKSI
echo  Jalankan ini SEKALI setelah instalasi
echo  atau setelah update source code.
echo ============================================
echo.
call npm run build
echo.
echo Selesai. Jalankan "MULAI-SERVER.bat" untuk menyalakan aplikasi.
pause
