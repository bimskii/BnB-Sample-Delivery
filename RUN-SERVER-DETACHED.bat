@echo off
rem Launcher terpisah (kompatibilitas lama): perilaku yang sama dengan MULAI-SERVER.bat,
rem karena MULAI-SERVER.bat sekarang sudah menyalakan server di latar belakang.
cd /d "%~dp0"
call MULAI-SERVER.bat
