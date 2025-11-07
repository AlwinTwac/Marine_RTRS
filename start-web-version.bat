@echo off
echo ========================================
echo Maritime Emergency Response System
echo Web Version Startup Script
echo ========================================
echo.

REM Check if MySQL is running
echo [1/6] Checking MySQL service...
sc query mysql80 >nul 2>&1
if %errorlevel% neq 0 (
    echo Starting MySQL service...
    net start mysql80
) else (
    echo MySQL service is already running.
)
echo.

REM Load sample data
echo [2/6] Loading sample data into database...
cd /d "%~dp0"
mysql -u mers_user -ppassword mers_db < Database\sample_data.sql 2>nul
if %errorlevel% equ 0 (
    echo Sample data loaded successfully.
) else (
    echo Warning: Could not load sample data. Database might already be populated.
)
echo.

REM Start Redis (if available)
echo [3/6] Starting Redis (optional)...
start /min redis-server 2>nul
if %errorlevel% equ 0 (
    echo Redis started successfully.
) else (
    echo Redis not available - continuing without caching.
)
echo.

REM Start PHP Backend
echo [4/6] Starting PHP Backend...
cd /d "%~dp0\Web_Backend\public"
start "MERS PHP Backend" cmd /k "echo MERS PHP Backend Running on http://localhost:8080 && php -S localhost:8080"
echo PHP Backend starting on http://localhost:8080
echo.

REM Wait a moment for PHP to start
timeout /t 3 /nobreak >nul

REM Start Java Services
echo [5/6] Starting Java Services...
cd /d "%~dp0\Java_Services"
if exist "target\marine-emergency-services-1.0.0.jar" (
    start "MERS Java Services" cmd /k "echo MERS Java Services Running on http://localhost:8081 && java -jar target\marine-emergency-services-1.0.0.jar"
    echo Java Services starting on http://localhost:8081
) else (
    echo Warning: Java Services JAR not found. Please build the project first:
    echo   cd Java_Services
    echo   mvn clean package -DskipTests
)
echo.

REM Start Web Interface
echo [6/6] Starting Web Interface...
cd /d "%~dp0\Web_Interface"
start "MERS Web Interface" cmd /k "echo MERS Web Interface Running on http://localhost:8000 && python -m http.server 8000"
echo Web Interface starting on http://localhost:8000
echo.

echo ========================================
echo MERS Web Version Started Successfully!
echo ========================================
echo.
echo Access Points:
echo - Web Interface: http://localhost:8000
echo - PHP API:       http://localhost:8080/api/v1/health
echo - Java Services: http://localhost:8081/actuator/health
echo.
echo Default Login:
echo - Username: admin
echo - Password: password
echo.
echo Troubleshooting:
echo - Press Ctrl+Shift+D in the web interface for debug panel
echo - Check console logs in browser developer tools
echo - Verify all services are running in their respective windows
echo.
echo Press any key to open the web interface...
pause >nul

REM Open web browser
start http://localhost:8000

echo.
echo All services started! Check the individual command windows for logs.
echo Press any key to exit this script (services will continue running)...
pause >nul
