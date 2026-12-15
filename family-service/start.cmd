@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 LTS from https://nodejs.org/ first. & pause & exit /b 1)
node start.mjs
pause
