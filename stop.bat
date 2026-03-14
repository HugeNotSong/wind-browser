@echo off
echo Stopping Wind Browser Server...

:: 方法1：使用netstat查找端口5000的进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5000') do (
    echo Found process %%a on port 5000
    taskkill /F /PID %%a >nul 2>&1
    if errorlevel 1 (
        echo Failed to kill process %%a, trying alternative method...
    ) else (
        echo Successfully killed process %%a
    )
)

:: 方法2：直接停止所有Python进程（更可靠）
echo Stopping all Python processes...
taskkill /F /IM python.exe >nul 2>&1
taskkill /F /IM pythonw.exe >nul 2>&1

echo Server stopped successfully!
pause