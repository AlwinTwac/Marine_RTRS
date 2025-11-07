@echo off
echo ========================================
echo MERS ESP32 Auto-Fit Map Demo
echo ========================================
echo.

echo 🚀 Starting MERS ESP32 Integration Demo with Auto-Fit Map
echo.
echo This demo will:
echo 1. Start the MERS backend
echo 2. Launch the ESP32 simulator (3 vessels)
echo 3. Open the dashboard with auto-fitting map
echo.
echo The map will automatically center and zoom to show all vessels!
echo.

REM Start MERS backend in background
echo [1/3] Starting MERS backend...
start /B cmd /C "cd ..\Web_Backend\public && php -S localhost:8080 > backend.log 2>&1"
timeout /t 3 /nobreak > nul

REM Start ESP32 simulator in background
echo [2/3] Starting ESP32 simulator...
start /B cmd /C "python lora_receiver_simulator.py > simulator.log 2>&1"
timeout /t 2 /nobreak > nul

REM Open dashboard
echo [3/3] Opening MERS dashboard...
start http://localhost:8000

echo.
echo ✅ Demo started! Check your browser for the MERS dashboard.
echo.
echo The map should automatically:
echo - Center on the vessel locations
echo - Zoom to show all vessels
echo - Update in real-time as vessels move
echo.
echo Use the "Fit Vessels" button in the top-left to re-center manually.
echo.

pause
