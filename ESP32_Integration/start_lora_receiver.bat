@echo off
echo ========================================
echo MERS ESP32 LoRa Receiver
echo ========================================
echo.

REM Check if Python is available
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.7 or higher
    pause
    exit /b 1
)

echo ✅ Python found
echo.

REM Install requirements if needed
echo 📦 Installing Python requirements...
pip install -r requirements.txt

if %errorlevel% neq 0 (
    echo ❌ Failed to install requirements
    pause
    exit /b 1
)

echo ✅ Requirements installed
echo.

REM Start the LoRa receiver
echo 🚀 Starting ESP32 LoRa Receiver...
echo.
echo Configuration:
echo - Serial Port: COM3 (change in lora_receiver.py if needed)
echo - Baud Rate: 115200
echo - API URL: http://localhost:8080/api-test.php/api/v1
echo - Proximity Threshold: 100 meters
echo.
echo Press Ctrl+C to stop the receiver
echo.

python lora_receiver.py

pause
