#!/usr/bin/env python3
"""
Find available COM ports on Windows
"""

import serial.tools.list_ports
import sys

def find_com_ports():
    """Find and display all available COM ports"""
    print("🔍 Scanning for available COM ports...")
    print("=" * 50)
    
    ports = serial.tools.list_ports.comports()
    
    if not ports:
        print("❌ No COM ports found!")
        print("\nPossible solutions:")
        print("1. Connect your ESP32 via USB")
        print("2. Install ESP32 drivers")
        print("3. Check Device Manager for port issues")
        return None
    
    print(f"✅ Found {len(ports)} COM port(s):")
    print()
    
    for i, port in enumerate(ports, 1):
        print(f"{i}. Port: {port.device}")
        print(f"   Description: {port.description}")
        print(f"   Hardware ID: {port.hwid}")
        
        # Check if it looks like an ESP32
        if any(keyword in port.description.lower() for keyword in ['usb', 'serial', 'cp210', 'ch340', 'esp']):
            print(f"   🎯 This looks like an ESP32/Arduino device!")
        print()
    
    return [port.device for port in ports]

def test_port(port_name, baud_rate=115200):
    """Test if a port can be opened"""
    try:
        ser = serial.Serial(port_name, baud_rate, timeout=1)
        ser.close()
        return True
    except Exception as e:
        print(f"❌ Cannot open {port_name}: {e}")
        return False

if __name__ == "__main__":
    ports = find_com_ports()
    
    if ports:
        print("🧪 Testing ports...")
        print("-" * 30)
        
        working_ports = []
        for port in ports:
            if test_port(port):
                print(f"✅ {port} - Working")
                working_ports.append(port)
            else:
                print(f"❌ {port} - Cannot open")
        
        if working_ports:
            print(f"\n🎉 Recommended COM port(s): {', '.join(working_ports)}")
            print(f"\nTo use with LoRa receiver, update lora_receiver.py:")
            print(f"SERIAL_PORT = '{working_ports[0]}'")
        else:
            print("\n❌ No working COM ports found!")
    
    input("\nPress Enter to exit...")
