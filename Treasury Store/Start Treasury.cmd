@echo off
title Treasury store
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed to run the store. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)
echo Keep this window open while you use the store. Close it to stop.
node server/index.js --open
pause
