@echo off
setlocal
cd /d "%~dp0"

rem Si el servidor ya está escuchando en el puerto 8000, solo abre el navegador.
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if %errorlevel%==0 goto open

rem Levanta el servidor local en una ventana aparte.
start "POZO DEL CLIMA - servidor" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8000
timeout /t 2 /nobreak >nul

:open
start "" "http://localhost:8000/"
