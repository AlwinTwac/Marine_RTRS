#!/usr/bin/env python3
"""
Maritime Emergency Response System - ESP32 LoRa Receiver
Receives GPS data from ESP32 devices via LoRa and forwards to MERS API
"""

import serial
import json
import time
import requests
import threading
from datetime import datetime
import logging
import math

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('lora_receiver.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class LoRaReceiver:
    def __init__(self, serial_port='COM3', baud_rate=115200, api_base_url='http://localhost:8080/api-test.php/api/v1'):
        self.serial_port = serial_port
        self.baud_rate = baud_rate
        self.api_base_url = api_base_url
        self.ser = None
        self.running = False
        self.vessels = {}  # Track known vessels
        self.proximity_threshold = 100  # meters
        self.last_proximity_check = 0
        
    def connect_serial(self):
        """Connect to LoRa receiver via serial"""
        try:
            self.ser = serial.Serial(self.serial_port, self.baud_rate, timeout=1)
            logger.info(f"Connected to LoRa receiver on {self.serial_port}")
            return True
        except Exception as e:
            logger.error(f"Failed to connect to serial port: {e}")
            return False
    
    def parse_gps_data(self, data_string):
        """Parse GPS data from ESP32 format: LAT,LON,SAT,ALT"""
        try:
            if data_string.strip() == "INVALID":
                return None
                
            parts = data_string.strip().split(',')
            if len(parts) >= 4:
                return {
                    'latitude': float(parts[0]),
                    'longitude': float(parts[1]),
                    'satellites': int(parts[2]),
                    'altitude': float(parts[3]),
                    'timestamp': datetime.now().isoformat()
                }
        except Exception as e:
            logger.error(f"Error parsing GPS data '{data_string}': {e}")
        return None
    
    def calculate_distance(self, lat1, lon1, lat2, lon2):
        """Calculate distance between two GPS coordinates in meters"""
        R = 6371000  # Earth's radius in meters
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = (math.sin(delta_lat/2) * math.sin(delta_lat/2) +
             math.cos(lat1_rad) * math.cos(lat2_rad) *
             math.sin(delta_lon/2) * math.sin(delta_lon/2))
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
        
        return R * c
    
    def check_proximity_alerts(self):
        """Check if any vessels are too close to each other"""
        current_time = time.time()
        if current_time - self.last_proximity_check < 10:  # Check every 10 seconds
            return
            
        self.last_proximity_check = current_time
        vessel_list = list(self.vessels.values())
        
        for i, vessel1 in enumerate(vessel_list):
            for vessel2 in vessel_list[i+1:]:
                if vessel1['gps_data'] and vessel2['gps_data']:
                    distance = self.calculate_distance(
                        vessel1['gps_data']['latitude'],
                        vessel1['gps_data']['longitude'],
                        vessel2['gps_data']['latitude'],
                        vessel2['gps_data']['longitude']
                    )
                    
                    if distance < self.proximity_threshold:
                        self.send_proximity_alert(vessel1, vessel2, distance)
    
    def send_proximity_alert(self, vessel1, vessel2, distance):
        """Send proximity alert to MERS API"""
        alert_data = {
            'type': 'proximity',
            'priority': 'high',
            'message': f"Proximity Alert: {vessel1['name']} and {vessel2['name']} are {distance:.1f}m apart",
            'vessel1_id': vessel1['vessel_id'],
            'vessel2_id': vessel2['vessel_id'],
            'distance': distance,
            'timestamp': datetime.now().isoformat()
        }
        
        try:
            response = requests.post(f"{self.api_base_url}/alerts", json=alert_data, timeout=5)
            if response.status_code == 200:
                logger.warning(f"PROXIMITY ALERT: {alert_data['message']}")
            else:
                logger.error(f"Failed to send proximity alert: {response.status_code}")
        except Exception as e:
            logger.error(f"Error sending proximity alert: {e}")
    
    def register_vessel(self, device_id):
        """Auto-register a new ESP32 vessel"""
        vessel_data = {
            'vessel_name': f'ESP32-{device_id}',
            'imo_number': f'ESP{device_id:04d}',
            'vessel_type': 'research',
            'captain_name': 'ESP32 Operator',
            'is_active': True,
            'esp32_device_id': device_id
        }
        
        try:
            response = requests.post(f"{self.api_base_url}/vessels", json=vessel_data, timeout=5)
            if response.status_code == 200:
                result = response.json()
                if result.get('success'):
                    vessel_id = result['data']['vessel_id']
                    logger.info(f"Auto-registered vessel ESP32-{device_id} with ID {vessel_id}")
                    return vessel_id
        except Exception as e:
            logger.error(f"Error registering vessel: {e}")
        return None
    
    def update_vessel_position(self, vessel_id, gps_data):
        """Update vessel position in MERS API"""
        position_data = {
            'vessel_id': vessel_id,
            'latitude': gps_data['latitude'],
            'longitude': gps_data['longitude'],
            'altitude': gps_data['altitude'],
            'satellites': gps_data['satellites'],
            'timestamp': gps_data['timestamp'],
            'source': 'ESP32_LoRa'
        }
        
        try:
            response = requests.post(f"{self.api_base_url}/vessels/{vessel_id}/position", json=position_data, timeout=5)
            if response.status_code == 200:
                logger.debug(f"Updated position for vessel {vessel_id}")
                return True
        except Exception as e:
            logger.error(f"Error updating vessel position: {e}")
        return False
    
    def process_lora_message(self, message, device_id=None):
        """Process incoming LoRa message"""
        gps_data = self.parse_gps_data(message)
        
        if not gps_data:
            logger.debug(f"Invalid GPS data from device {device_id}: {message}")
            return
        
        # Auto-detect device ID if not provided (you might implement RSSI-based detection)
        if device_id is None:
            device_id = 1  # Default for now, could be enhanced
        
        # Check if vessel exists
        if device_id not in self.vessels:
            vessel_id = self.register_vessel(device_id)
            if vessel_id:
                self.vessels[device_id] = {
                    'vessel_id': vessel_id,
                    'name': f'ESP32-{device_id}',
                    'gps_data': None,
                    'last_seen': time.time()
                }
        
        if device_id in self.vessels:
            # Update vessel data
            self.vessels[device_id]['gps_data'] = gps_data
            self.vessels[device_id]['last_seen'] = time.time()
            
            # Update position in API
            self.update_vessel_position(self.vessels[device_id]['vessel_id'], gps_data)
            
            logger.info(f"ESP32-{device_id}: Lat={gps_data['latitude']:.6f}, "
                       f"Lon={gps_data['longitude']:.6f}, Sats={gps_data['satellites']}")
        
        # Check for proximity alerts
        self.check_proximity_alerts()
    
    def listen_for_lora_data(self):
        """Main loop to listen for LoRa data"""
        logger.info("Starting LoRa data listener...")
        
        while self.running:
            try:
                if self.ser and self.ser.in_waiting > 0:
                    line = self.ser.readline().decode('utf-8').strip()
                    
                    # Look for GPS data pattern
                    if ',' in line and ('.' in line or line == "INVALID"):
                        # This looks like GPS data
                        self.process_lora_message(line)
                    else:
                        # Log other messages for debugging
                        logger.debug(f"LoRa message: {line}")
                
                time.sleep(0.1)
                
            except Exception as e:
                logger.error(f"Error reading LoRa data: {e}")
                time.sleep(1)
    
    def start(self):
        """Start the LoRa receiver"""
        if not self.connect_serial():
            return False
        
        self.running = True
        
        # Start listening thread
        listen_thread = threading.Thread(target=self.listen_for_lora_data)
        listen_thread.daemon = True
        listen_thread.start()
        
        logger.info("LoRa receiver started successfully")
        return True
    
    def stop(self):
        """Stop the LoRa receiver"""
        self.running = False
        if self.ser:
            self.ser.close()
        logger.info("LoRa receiver stopped")

def main():
    # Configuration
    SERIAL_PORT = 'COM4'  # Your ESP32 LoRa receiver port
    BAUD_RATE = 115200
    API_BASE_URL = 'http://localhost:8080/api-test.php/api/v1'
    
    receiver = LoRaReceiver(SERIAL_PORT, BAUD_RATE, API_BASE_URL)
    
    try:
        if receiver.start():
            logger.info("LoRa receiver is running. Press Ctrl+C to stop.")
            while True:
                time.sleep(1)
        else:
            logger.error("Failed to start LoRa receiver")
    except KeyboardInterrupt:
        logger.info("Shutting down LoRa receiver...")
        receiver.stop()

if __name__ == "__main__":
    main()
