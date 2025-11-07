#!/usr/bin/env python3
"""
Maritime Emergency Response System - ESP32 LoRa Receiver Simulator
Simulates ESP32 GPS data for testing without hardware
"""

import json
import time
import requests
import threading
from datetime import datetime
import logging
import math
import random

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('lora_receiver_simulator.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class LoRaSimulator:
    def __init__(self, api_base_url='http://localhost:8080/api-test.php/api/v1'):
        self.api_base_url = api_base_url
        self.running = False
        self.vessels = {}
        self.proximity_threshold = 100  # meters
        self.last_proximity_check = 0
        
        # Simulation parameters
        self.base_lat = 40.7128  # New York area
        self.base_lon = -74.0060
        self.num_vessels = 3
        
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
            'message': f"PROXIMITY ALERT: {vessel1['name']} and {vessel2['name']} are {distance:.1f}m apart",
            'vessel1_id': vessel1['vessel_id'],
            'vessel2_id': vessel2['vessel_id'],
            'distance': distance,
            'timestamp': datetime.now().isoformat()
        }
        
        try:
            response = requests.post(f"{self.api_base_url}/alerts", json=alert_data, timeout=5)
            if response.status_code == 200:
                logger.warning(f"🚨 PROXIMITY ALERT: {alert_data['message']}")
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
            'captain_name': 'ESP32 Simulator',
            'is_active': True,
            'esp32_device_id': device_id
        }
        
        try:
            response = requests.post(f"{self.api_base_url}/vessels", json=vessel_data, timeout=5)
            if response.status_code == 200:
                result = response.json()
                if result.get('success'):
                    vessel_id = result['data']['vessel_id']
                    logger.info(f"✅ Auto-registered vessel ESP32-{device_id} with ID {vessel_id}")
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
            'source': 'ESP32_Simulator'
        }
        
        try:
            response = requests.post(f"{self.api_base_url}/vessels/{vessel_id}/position", json=position_data, timeout=5)
            if response.status_code == 200:
                logger.debug(f"Updated position for vessel {vessel_id}")
                return True
        except Exception as e:
            logger.error(f"Error updating vessel position: {e}")
        return False
    
    def generate_gps_data(self, device_id, time_offset):
        """Generate realistic GPS data for simulation"""
        # Create different movement patterns for each device
        t = time.time() + time_offset
        
        if device_id == 1:
            # Device 1: Circular movement
            radius = 0.001  # ~100m
            angle = (t / 60) * 2 * math.pi  # Complete circle every minute
            lat = self.base_lat + radius * math.cos(angle)
            lon = self.base_lon + radius * math.sin(angle)
        elif device_id == 2:
            # Device 2: Linear movement
            speed = 0.0001  # degrees per second
            lat = self.base_lat + 0.002
            lon = self.base_lon + (t * speed) % 0.004 - 0.002
        else:
            # Device 3: Random walk
            if not hasattr(self, f'pos_{device_id}'):
                setattr(self, f'pos_{device_id}', [self.base_lat - 0.002, self.base_lon + 0.002])
            
            pos = getattr(self, f'pos_{device_id}')
            # Small random movement
            pos[0] += random.uniform(-0.00005, 0.00005)
            pos[1] += random.uniform(-0.00005, 0.00005)
            lat, lon = pos
        
        return {
            'latitude': lat,
            'longitude': lon,
            'satellites': random.randint(6, 12),
            'altitude': random.uniform(5.0, 15.0),
            'timestamp': datetime.now().isoformat()
        }
    
    def simulate_vessel(self, device_id):
        """Simulate a single vessel"""
        logger.info(f"🚢 Starting simulation for ESP32-{device_id}")
        
        # Register vessel
        vessel_id = self.register_vessel(device_id)
        if not vessel_id:
            logger.error(f"Failed to register vessel {device_id}")
            return
        
        self.vessels[device_id] = {
            'vessel_id': vessel_id,
            'name': f'ESP32-{device_id}',
            'gps_data': None,
            'last_seen': time.time()
        }
        
        time_offset = device_id * 10  # Stagger the movements
        
        while self.running:
            try:
                # Generate GPS data
                gps_data = self.generate_gps_data(device_id, time_offset)
                
                # Update vessel data
                self.vessels[device_id]['gps_data'] = gps_data
                self.vessels[device_id]['last_seen'] = time.time()
                
                # Update position in API
                self.update_vessel_position(vessel_id, gps_data)
                
                logger.info(f"📍 ESP32-{device_id}: Lat={gps_data['latitude']:.6f}, "
                           f"Lon={gps_data['longitude']:.6f}, Sats={gps_data['satellites']}")
                
                # Check for proximity alerts
                self.check_proximity_alerts()
                
                # Wait 5 seconds (simulate ESP32 transmission interval)
                time.sleep(5)
                
            except Exception as e:
                logger.error(f"Error simulating vessel {device_id}: {e}")
                time.sleep(1)
    
    def start(self):
        """Start the simulation"""
        logger.info("🚀 Starting ESP32 LoRa Simulation...")
        logger.info(f"📊 Simulating {self.num_vessels} vessels")
        logger.info(f"📍 Base location: {self.base_lat:.6f}, {self.base_lon:.6f}")
        logger.info(f"⚠️  Proximity threshold: {self.proximity_threshold}m")
        logger.info("=" * 60)
        
        self.running = True
        
        # Start simulation threads for each vessel
        threads = []
        for device_id in range(1, self.num_vessels + 1):
            thread = threading.Thread(target=self.simulate_vessel, args=(device_id,))
            thread.daemon = True
            thread.start()
            threads.append(thread)
            time.sleep(2)  # Stagger vessel starts
        
        logger.info("✅ All vessels started. Press Ctrl+C to stop simulation.")
        return True
    
    def stop(self):
        """Stop the simulation"""
        self.running = False
        logger.info("🛑 Simulation stopped")

def main():
    API_BASE_URL = 'http://localhost:8080/api-test.php/api/v1'
    
    simulator = LoRaSimulator(API_BASE_URL)
    
    try:
        if simulator.start():
            while True:
                time.sleep(1)
    except KeyboardInterrupt:
        logger.info("🛑 Shutting down simulator...")
        simulator.stop()

if __name__ == "__main__":
    main()
