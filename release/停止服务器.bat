@echo off
echo 正在停止 Wind Browser 服务器...
echo.

:: 停止 WindBrowser.exe 进程
taskkill /F /IM WindBrowser.exe >nul 2>&1
if errorlevel 1 (
    echo 未找到 WindBrowser.exe 进程
) else (
    echo 已停止 WindBrowser.exe
)

:: 停止所有 Python 进程（备用）
taskkill /F /IM python.exe >nul 2>&1
taskkill /F /IM pythonw.exe >nul 2>&1

echo.
echo 服务器已停止！
echo.
pause
