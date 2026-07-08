@echo off
chcp 65001 > nul
echo ====================================
echo   API Key Manager 启动脚本
echo ====================================
echo.

if not exist "node_modules" (
  echo 正在安装依赖...
  call npm install
  if errorlevel 1 (
    echo 依赖安装失败，请检查网络连接
    pause
    exit /b 1
  )
)

echo 正在启动应用...
call npm start

pause
