@echo off
chcp 65001 >nul
echo ================================================
echo   Wind Browser - 风浏览器
echo ================================================
echo.
echo 正在启动服务器...
echo.

:: 检查是否已经有实例在运行
netstat -ano | findstr :5000 >nul
if not errorlevel 1 (
    echo.
    echo [警告] 检测到端口5000已被占用！
    echo 正在停止旧进程...
    taskkill /F /IM FileBrowser.exe >nul 2>&1
    taskkill /F /IM python.exe >nul 2>&1
    timeout /t 2 /nobreak >nul
)

echo.
echo [信息] 启动 Wind Browser 服务器...
echo.

:: 启动程序
start "" WindBrowser.exe

echo.
echo ================================================
echo   服务器已启动！
echo ================================================
echo.
echo 请在手机浏览器中访问以下地址：
echo   本地访问: http://127.0.0.1:5000
echo.
echo 等待服务器完全启动后，查看上方显示的
echo Network URL，在手机浏览器中输入该地址
echo.
echo 按任意键关闭此窗口（服务器将继续运行）
echo ================================================
echo.

pause >nul
