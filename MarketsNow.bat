@echo off
set "PATH=C:\Users\Jim\.nvm\versions\node\v26.13.1\bin;%PATH%"
cd /d "C:\Users\Jim\Documents\React\markets-now"

start /min "MarketsNowServer" cmd /c "http-server build -a 127.0.0.1 -p 1969 -c-1"

timeout /t 2 /nobreak >nul

start /wait "" msedge --app=http://127.0.0.1:1969 --user-data-dir="%TEMP%\MarketsNowProfile" --window-size=950,600 --disable-background-timer-throttling --disable-renderer-backgrounding

taskkill /FI "WINDOWTITLE eq MarketsNowServer*" /T /F >nul 2>&1
