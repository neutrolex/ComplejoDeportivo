@echo off
rem Abre el sistema con datos inventados, sin tocar nada real.
title Complejo Deportivo
cd /d "%~dp0"
if not exist node_modules call "%~dp0preparar.bat"
if not exist node_modules exit /b 1
call npm run --silent demo
pause
