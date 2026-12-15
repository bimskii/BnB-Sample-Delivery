@echo off
title B^&B SAMPLE DELIVERY - Server
cd /d "%~dp0"

rem --- Gunakan Node.js portable bila tersedia di lokasi default ---
if exist "C:\Users\bimsk\nodejs\node-v22.14.0-win-x64\node.exe" set PATH=C:\Users\bimsk\nodejs\node-v22.14.0-win-x64;%PATH%

echo ============================================
echo  B^&B SAMPLE DELIVERY - SERVER JARINGAN LOKAL
echo  Aplikasi berjalan di port 3000 (latar belakang)
echo  Komputer lain akses: http://[IP-SERVER]:3000
echo ============================================
echo.

rem --- Cek: apakah server sudah berjalan di port 3000? ---
set "PID="
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /C:":3000 " ^| findstr "LISTENING"') do set "PID=%%a"
if not "%PID%"=="" (
    echo Server SUDAH berjalan di port 3000 ^(PID %PID%^).
    echo Aplikasi dapat langsung dibuka di http://localhost:3000
    echo.
    echo Untuk mematikan server, gunakan MATIKAN-SERVER.bat.
    echo.
    pause
    exit /b 0
)

echo Menyalakan server di latar belakang (tanpa jendela)...
powershell -NoProfile -WindowStyle Hidden -Command "Start-Process -FilePath 'cmd.exe' -ArgumentList '/c npm start -- -H 0.0.0.0 > server.log 2>&1' -WorkingDirectory '%CD%' -WindowStyle Hidden"

rem --- Tunggu sampai server benar-benar hidup (maks. 30 detik) ---
set MENUNGGU=0
:CEK
ping -n 3 127.0.0.1 >nul
set /a MENUNGGU+=2
set "OK="
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /C:":3000 " ^| findstr "LISTENING"') do set "OK=%%a"
if not "%OK%"=="" goto JALAN
if %MENUNGGU% lss 30 goto CEK
echo.
echo GAGAL menyalakan server. Buka server.log untuk melihat penyebabnya.
echo.
pause
exit /b 1

:JALAN
echo Server berjalan di latar belakang ^(PID %OK%^). Tidak ada jendela server.
echo.
echo   Buka aplikasi  : http://localhost:3000
echo   Matikan server : jalankan MATIKAN-SERVER.bat (satu-satunya cara)
echo   Log server     : file server.log di folder aplikasi
echo.
echo Jendela ini boleh ditutup kapan saja - server TETAP berjalan.
echo.
ping -n 16 127.0.0.1 >nul
