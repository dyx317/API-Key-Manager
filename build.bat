@echo off
chcp 65001 > nul
echo ====================================
echo   API Key Manager 打包脚本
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

echo 正在打包应用程序...
call npm run build

if errorlevel 1 (
  echo 打包失败，请检查错误信息
  pause
  exit /b 1
)

echo.
echo ====================================
echo   打包完成！
echo   输出目录: dist
echo ====================================
pause
