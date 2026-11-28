@echo off
cd /d "%~dp0"

start /min "MarketsNowServer" cmd /c "http-server build -a 127.0.0.1 -p 1969 -c-1"

timeout /t 2 /nobreak >nul

start /wait "" msedge --app=http://127.0.0.1:1969 --user-data-dir="%TEMP%\MarketsNowProfile" --window-size=680,620

taskkill /FI "WINDOWTITLE eq MarketsNowServer*" /T /F >nul 2>&1
