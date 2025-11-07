# ESP32 LoRa Integration for MERS

This integration allows your ESP32 devices with GPS and LoRa to automatically appear as vessels in the MERS dashboard with real-time position tracking and proximity alerts.

## 🚀 Quick Start

### Hardware Requirements

1. **ESP32 Sender** (your existing device):
   - ESP32 board
   - LoRa module (SX1276/SX1278)
   - GPS module
   - Your existing code

2. **ESP32 Receiver** (new device):
   - ESP32 board
   - LoRa module (SX1276/SX1278)
   - USB connection to computer

### Software Setup

1. **Install Python Requirements**:
   ```bash
   cd ESP32_Integration
   pip install -r requirements.txt
   ```

2. **Upload Receiver Code**:
   - Open `esp32_receiver_code.ino` in Arduino IDE
   - Upload to your ESP32 receiver
   - Connect via USB to your computer

3. **Configure Serial Port**:
   - Check which COM port your ESP32 receiver is on
   - Update `SERIAL_PORT` in `lora_receiver.py` (default: COM4)

4. **Start the System**:
   ```bash
   # Start MERS backend first
   cd ../Web_Backend/public
   php -S localhost:8080
   
   # Start LoRa receiver
   cd ../ESP32_Integration
   python lora_receiver.py
   # OR use the batch file:
   start_lora_receiver.bat
   ```

## 🗺️ Auto-Fit Map Feature

The dashboard map now **automatically centers and zooms** to show your ESP32 vessels!

### How It Works

- **Automatic Detection**: When vessels are detected, the map immediately centers on them
- **Smart Zooming**: 
  - Single vessel: Centers with zoom level 15
  - Multiple vessels: Fits all vessels in view with optimal zoom
- **Real-Time Updates**: Map adjusts as vessels move
- **Manual Control**: Use the "Fit Vessels" button (top-left) to re-center anytime

### Map Behavior

1. **Initial Load**: Map starts at default view
2. **First Vessel**: Map centers on the vessel when detected
3. **Multiple Vessels**: Map fits bounds to show all vessels
4. **Real-Time**: Map updates every 30 seconds with new positions

## 📊 Dashboard Features

### Real-Time Tracking
- **Active Vessels**: Shows count of ESP32 devices
- **Live Map**: Displays actual GPS positions with auto-fit
- **Position Updates**: Every 5 seconds from your ESP32s

### Proximity Alerts
- **Automatic Detection**: When vessels are < 100m apart
- **Alert Details**: Shows vessel names and exact distance
- **Real-Time Notifications**: Immediate dashboard updates

### Vessel Information
- **Auto-Generated Names**: ESP32-1, ESP32-2, etc.
- **GPS Quality**: Satellite count and signal strength
- **Last Seen**: Timestamp of last position update

## ⚙️ Configuration

### Proximity Threshold
Change the alert distance in `lora_receiver.py`:
```python
self.proximity_threshold = 100  # meters
```

### Device Identification
The system uses RSSI (signal strength) to estimate device IDs:
- Very strong signal (-50 dBm): Device 1
- Medium signal (-70 dBm): Device 2
- Weak signal (-90 dBm): Device 3
- Very weak signal (<-90 dBm): Device 4

### LoRa Settings
Ensure all ESP32s use the same LoRa configuration:
```cpp
LoRa.setSyncWord(0xF3);
LoRa.setSpreadingFactor(7);
LoRa.setSignalBandwidth(125E3);
LoRa.setCodingRate4(5);
```

## 🔍 Troubleshooting

### No Vessels Appearing
1. Check serial port connection
2. Verify LoRa frequency (433MHz)
3. Ensure GPS has valid fix
4. Check Python script logs

### No Proximity Alerts
1. Verify vessels are within 100m
2. Check that both vessels have valid GPS
3. Ensure alerts table is created in database

### Position Not Updating
1. Check GPS signal quality (satellite count)
2. Verify LoRa transmission interval (5 seconds)
3. Check database connection

### Map Not Auto-Centering
1. Ensure vessels have valid latitude/longitude
2. Check browser console for JavaScript errors
3. Use the "Fit Vessels" button manually

## 📈 Presentation Demo

### Setup for Demo
1. **Run the Complete Demo**:
   ```bash
   cd ESP32_Integration
   run_demo.bat
   ```
   
   This automatically:
   - Starts the MERS backend
   - Launches the ESP32 simulator (3 vessels)
   - Opens the dashboard

2. **Manual Setup**:
   ```bash
   # Terminal 1: Backend
   cd Web_Backend/public
   php -S localhost:8080
   
   # Terminal 2: Simulator
   cd ESP32_Integration
   python lora_receiver_simulator.py
   
   # Open dashboard
   http://localhost:8000
   ```

### Demo Scenarios
1. **Vessel Detection**: Watch map auto-center as vessels appear
2. **Position Tracking**: See real-time GPS updates with auto-fit
3. **Proximity Alert**: Vessels get close → alert triggers
4. **Map Controls**: Use "Fit Vessels" button to re-center

## 🎯 Key Features for Demo:

- ✅ **Auto-Centering Map**: Instantly focuses on vessel locations
- ✅ **Smart Zooming**: Optimal view for single or multiple vessels
- ✅ **Real-Time Tracking**: Live position updates every 5 seconds
- ✅ **Proximity Alerts**: Automatic collision warnings
- ✅ **Professional Interface**: Complete maritime system

## 🚢 Your ESP32 Code Integration

Your existing ESP32 code is perfect! The system expects this format:
```
LAT,LON,SAT,ALT
```

Example: `40.712800,-74.006000,8,10.5`

No changes needed to your sender code - the receiver handles everything!

---

**Perfect for presentations!** 🎉

Your ESP32s become vessels with full tracking, alerts, and **automatic map centering**.
