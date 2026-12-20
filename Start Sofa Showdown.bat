@echo off
rem Double-click to play on Windows: serves the game locally and opens it in Chrome (or Edge).
cd /d "%~dp0"
title Sofa Showdown
set "PY="
py -3 --version >nul 2>&1 && set "PY=py -3"
if not defined PY python --version >nul 2>&1 && set "PY=python"
if not defined PY (
  echo Sofa Showdown needs Python for its little web server, and it isn't installed.
  echo Install it free from https://www.python.org/downloads/
  echo During setup, tick "Add python.exe to PATH". Then double-click this file again.
  echo.
  pause
  exit /b 1
)
echo Sofa Showdown is starting at http://localhost:8765/
echo Leave this window open while you play. Close it to stop.
%PY% serve.py 8765 --open
if errorlevel 1 pause
