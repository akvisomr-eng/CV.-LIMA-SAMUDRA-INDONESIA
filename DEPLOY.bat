@echo off
REM =====================================================================
REM  Klik dua kali file ini untuk deploy database ke Supabase (Windows)
REM =====================================================================
title LSI Enterprise - Deploy Database
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\deploy.ps1"
echo.
echo Selesai. Tekan tombol apa saja untuk menutup.
pause >nul
