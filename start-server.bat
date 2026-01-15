@echo off
echo ================================================
echo   IoT Dashboard Server
echo ================================================
echo.
echo Dang khoi dong server...
echo.

REM Lay dia chi IP cua may
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    set IP=%%a
    goto :found
)

:found
echo Server dang chay tai:
echo   - Local:   http://localhost:8000
echo   - Network: http://172.11.153.175:8000
echo.
echo Cac thiet bi khac co the truy cap qua: http://172.11.153.175:8000
echo.
echo Nhan Ctrl+C de dung server
echo ================================================
echo.

REM Mo trinh duyet
start http://localhost:8000

REM Khoi dong Python HTTP server
python -m http.server 8000 --bind 0.0.0.0

pause
