@echo off
setlocal

powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_uv.ps1"
set "EXIT_CODE=%ERRORLEVEL%"

exit /b %EXIT_CODE%
