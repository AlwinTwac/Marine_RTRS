@echo off
echo ========================================
echo MERS Java Services Startup
echo ========================================
echo.

REM Check if Java is available
java -version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Java is not installed or not in PATH
    echo Please install Java JDK 8 or higher
    pause
    exit /b 1
)

echo ✅ Java found
echo.

REM Compile the Java service
echo 📦 Compiling Java service...
javac SimpleWebSocketServer.java
if %errorlevel% neq 0 (
    echo ❌ Compilation failed
    pause
    exit /b 1
)

echo ✅ Compilation successful
echo.

REM Start the service
echo 🚀 Starting MERS Java Services...
echo.
java SimpleWebSocketServer

pause
