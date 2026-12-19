@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "app\moira-desktop.jar" (
  echo 找不到 app\moira-desktop.jar，请确认已完整解压整个文件夹。
  pause
  exit /b 1
)
if exist "runtime\bin\javaw.exe" (
  start "" "runtime\bin\javaw.exe" -Dfile.encoding=UTF-8 -Xmx768m -jar "app\moira-desktop.jar"
) else (
  start "" javaw -Dfile.encoding=UTF-8 -Xmx768m -jar "app\moira-desktop.jar"
)
