@echo off
REM Ensures Node is on PATH (fixes "node is not recognized" when using tsx watch on Windows)
set "PATH=%ProgramFiles%\nodejs;%PATH%"
cd /d "%~dp0"
call npm run dev
