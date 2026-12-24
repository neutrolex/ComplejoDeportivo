@echo off
rem Prepara el sistema en una PC nueva, o despues de descargar cambios.
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=26?0:1)" 2>nul
if errorlevel 1 (
  echo Falta Node.js 26 o una version mas nueva. Instalalo desde https://nodejs.org
  pause
  exit /b 1
)
echo Instalando las librerias, con las mismas versiones de siempre...
call npm ci
if errorlevel 1 (
  echo No se pudo instalar. Revisa tu conexion a internet y vuelve a intentarlo.
  pause
  exit /b 1
)
echo Todo listo.
