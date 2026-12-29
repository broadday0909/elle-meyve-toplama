@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0unity\kur_ve_baslat.ps1"
if %ERRORLEVEL% NEQ 0 pause
