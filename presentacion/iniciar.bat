@echo off
rem Arranca el servidor local en el puerto 8001 y abre la presentacion en Chrome.
rem Deja abierta esta ventana mientras expones. Para terminar, cierrala.
chcp 65001 >nul
title Puertos secos - servidor (no cerrar)
cd /d "%~dp0"

set "PY="
if exist "..\.tools\python\python.exe" set PY="%~dp0..\.tools\python\python.exe"
if not defined PY ( where py >nul 2>nul && set "PY=py -3" )
if not defined PY ( where python >nul 2>nul && set "PY=python" )
if not defined PY (
  echo No encuentro Python. Plan B: abre entrega\presentacion.html con doble clic.
  pause
  exit /b 1
)

echo.
echo   Presentacion:  http://localhost:8001
echo   P o N abre el presentador. F11 pone la pantalla completa. R abre la reserva.
echo.
%PY% herramientas\servidor.py --abrir
echo.
echo El servidor se ha parado. Si el puerto 8001 ya estaba en uso, la presentacion ya esta abierta.
pause
