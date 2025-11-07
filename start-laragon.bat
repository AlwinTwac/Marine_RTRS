@echo off
echo ========================================
echo MERS - Laragon Setup Script
echo ========================================
echo.

REM Check if Laragon MySQL is running on port 1429
echo [1/5] Checking Laragon MySQL connection...
netstat -ano | findstr :1429 >nul
if %errorlevel% neq 0 (
    echo ERROR: MySQL not running on port 1429
    echo Please start Laragon and ensure MySQL is running
    echo Check Laragon control panel
    pause
    exit /b 1
) else (
    echo ✓ MySQL is running on port 1429
)
echo.

REM Test database connection
echo [2/5] Testing database connection...
mysql -h 127.0.0.1 -P 1429 -u root -e "SELECT 1;" 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Cannot connect to MySQL
    echo Please check:
    echo - Laragon MySQL service is started
    echo - Port 1429 is correct
    echo - MySQL credentials are valid
    pause
    exit /b 1
) else (
    echo ✓ Database connection successful
)
echo.

REM Create database and user if they don't exist
echo [3/5] Setting up MERS database...
mysql -h 127.0.0.1 -P 1429 -u root -e "CREATE DATABASE IF NOT EXISTS mers_db;" 2>nul
mysql -h 127.0.0.1 -P 1429 -u root -e "CREATE USER IF NOT EXISTS 'mers_user'@'%%' IDENTIFIED BY 'password';" 2>nul
mysql -h 127.0.0.1 -P 1429 -u root -e "GRANT ALL PRIVILEGES ON mers_db.* TO 'mers_user'@'%%';" 2>nul
mysql -h 127.0.0.1 -P 1429 -u root -e "FLUSH PRIVILEGES;" 2>nul

REM Import schema and sample data
echo Importing database schema...
mysql -h 127.0.0.1 -P 1429 -u mers_user -ppassword mers_db < Database\mers_schema.sql 2>nul
if %errorlevel% equ 0 (
    echo ✓ Database schema imported
) else (
    echo ⚠ Schema might already exist
)

echo Importing sample data...
mysql -h 127.0.0.1 -P 1429 -u mers_user -ppassword mers_db < Database\sample_data.sql 2>nul
if %errorlevel% equ 0 (
    echo ✓ Sample data imported
) else (
    echo ⚠ Sample data might already exist
)
echo.

REM Start PHP Backend (using Laragon's PHP)
echo [4/5] Starting PHP Backend...
cd /d "%~dp0\Web_Backend\public"
start "MERS PHP Backend" cmd /k "echo MERS PHP Backend (Laragon) - http://localhost:8080 && php -S localhost:8080"
echo ✓ PHP Backend starting on http://localhost:8080
echo.

REM Wait for PHP to start
timeout /t 3 /nobreak >nul

REM Start Java Services (simplified version)
echo [5/5] Starting Java Services...
cd /d "%~dp0\Java_Services"

REM Check if Java is available
java -version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠ Java not found - skipping Java services
    echo Install Java JDK to enable WebSocket functionality
) else (
    echo Compiling Java services...
    javac SimpleWebSocketServer.java >nul 2>&1
    if %errorlevel% equ 0 (
        start "MERS Java Services" cmd /k "echo MERS Java Services (Laragon) - http://localhost:8081 && java SimpleWebSocketServer"
        echo ✓ Java Services starting on http://localhost:8081
    ) else (
        echo ⚠ Java compilation failed - check Java installation
    )
)
echo.

REM Start Web Interface
echo Starting Web Interface...
cd /d "%~dp0\Web_Interface"
start "MERS Web Interface" cmd /k "echo MERS Web Interface - http://localhost:8000 && python -m http.server 8000"
echo ✓ Web Interface starting on http://localhost:8000
echo.

echo ========================================
echo MERS Started with Laragon Configuration!
echo ========================================
echo.
echo Laragon Configuration:
echo - MySQL Host: 127.0.0.1:1429
echo - Database: mers_db
echo - User: mers_user
echo.
echo Access Points:
echo - Web Interface: http://localhost:8000
echo - PHP API: http://localhost:8080/api/v1/health
echo - Java Services: http://localhost:8081/actuator/health
echo.
echo Default Login:
echo - Username: admin
echo - Password: password
echo.
echo Troubleshooting:
echo - Check Laragon control panel if services fail
echo - Verify MySQL is running on port 1429
echo - Use HeidiSQL to verify database connection
echo.

REM Wait a moment then open browser
timeout /t 5 /nobreak >nul
start http://localhost:8000

echo Press any key to exit (services will continue running)...
pause >nul
