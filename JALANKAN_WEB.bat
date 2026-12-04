@echo off
setlocal
cd /d "%~dp0"

echo ==================================================
echo   Kriptolab - Menjalankan Aplikasi Web Kriptografi
echo ==================================================

where python >nul 2>nul
if %errorlevel%==0 (
    echo Membuka server lokal di http://localhost:8080 ...
    start "" "http://localhost:8080/index.html"
    python -m http.server 8080
) else (
    echo Python tidak ditemukan, membuka index.html langsung di browser...
    start "" "%~dp0index.html"
)
