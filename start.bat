@echo off
chcp 65001 >nul
echo ============================================
echo      Wind Browser - 风浏览器服务器
echo ============================================
echo.

REM 检查Python是否安装
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到Python，请先安装Python 3.7或更高版本
    echo 下载地址: https://www.python.org/downloads/
    pause
    exit /b 1
)

echo [1/3] 检查Python环境... 完成

REM 检查虚拟环境
if not exist "venv" (
    echo [2/3] 创建虚拟环境...
    python -m venv venv
) else (
    echo [2/3] 虚拟环境已存在
)

REM 激活虚拟环境
call venv\Scripts\activate.bat

REM 安装依赖
echo [3/3] 安装依赖...
pip install -r requirements.txt -q

echo.
echo ============================================
echo 启动服务器...
echo ============================================
echo.

REM 启动应用
python app.py

pause