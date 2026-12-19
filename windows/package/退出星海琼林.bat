@echo off
chcp 65001 >nul
set "PORT=17654"
if exist "%LOCALAPPDATA%\XinghaiQionglin\state\port.txt" set /p PORT=<"%LOCALAPPDATA%\XinghaiQionglin\state\port.txt"
where curl.exe >nul 2>nul
if %errorlevel%==0 (
  curl.exe -s -m 2 -X POST -H "X-Xinghai-Request: desktop" "http://127.0.0.1:%PORT%/api/shutdown" >nul 2>nul
) else (
  powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -Method Post -Headers @{'X-Xinghai-Request'='desktop'} -Uri ('http://127.0.0.1:%PORT%/api/shutdown') -TimeoutSec 2 | Out-Null } catch {}" >nul 2>nul
)
