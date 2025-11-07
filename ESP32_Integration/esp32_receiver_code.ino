/*
  Maritime Emergency Response System - ESP32 LoRa Receiver
  Receives GPS data from other ESP32 devices and forwards to computer via Serial
  
  Hardware Requirements:
  - ESP32 board
  - LoRa module (SX1276/SX1278)
  - USB connection to computer running Python receiver
  
  Connections:
  - LoRa SCK  -> GPIO 18
  - LoRa MISO -> GPIO 19  
  - LoRa MOSI -> GPIO 23
  - LoRa SS   -> GPIO 5
  - LoRa RST  -> GPIO 14
  - LoRa DIO0 -> GPIO 2
*/

#include <SPI.h>
#include <LoRa.h>

// Define LoRa pins
#define SCK 18
#define MISO 19
#define MOSI 23
#define SS 5
#define RST 14
#define DIO0 2

// Variables
int packetCount = 0;
unsigned long lastHeartbeat = 0;
const unsigned long heartbeatInterval = 30000; // Send heartbeat every 30 seconds

void setup() {
  Serial.begin(115200);
  while (!Serial);
  
  Serial.println("MERS LoRa Receiver Starting...");
  
  // Initialize LoRa
  SPI.begin(SCK, MISO, MOSI, SS);
  LoRa.setPins(SS, RST, DIO0);
  
  if (!LoRa.begin(433E6)) {
    Serial.println("LoRa init failed!");
    while (1) {
      delay(1000);
    }
  }
  
  // LoRa settings (must match sender)
  LoRa.setSyncWord(0xF3);
  LoRa.setSpreadingFactor(7);
  LoRa.setSignalBandwidth(125E3);
  LoRa.setCodingRate4(5);
  
  Serial.println("LoRa Receiver Ready!");
  Serial.println("Listening for ESP32 GPS data...");
  Serial.println("Format: GPS_DATA,RSSI,SNR,DEVICE_ID");
  Serial.println("========================================");
}

void loop() {
  // Check for incoming LoRa packets
  int packetSize = LoRa.parsePacket();
  if (packetSize) {
    receiveLoRaPacket();
  }
  
  // Send heartbeat to Python script
  if (millis() - lastHeartbeat >= heartbeatInterval) {
    sendHeartbeat();
    lastHeartbeat = millis();
  }
  
  delay(10);
}

void receiveLoRaPacket() {
  String receivedData = "";
  
  // Read packet
  while (LoRa.available()) {
    receivedData += (char)LoRa.read();
  }
  
  // Get signal quality
  int rssi = LoRa.packetRssi();
  float snr = LoRa.packetSnr();
  
  // Estimate device ID based on RSSI (simple method)
  int estimatedDeviceId = estimateDeviceId(rssi);
  
  // Send to Python script via Serial
  // Format: GPS_DATA,RSSI,SNR,DEVICE_ID
  Serial.print(receivedData);
  Serial.print(",");
  Serial.print(rssi);
  Serial.print(",");
  Serial.print(snr);
  Serial.print(",");
  Serial.println(estimatedDeviceId);
  
  packetCount++;
  
  // Debug info
  Serial.print("DEBUG: Packet #");
  Serial.print(packetCount);
  Serial.print(" | RSSI: ");
  Serial.print(rssi);
  Serial.print(" dBm | SNR: ");
  Serial.print(snr);
  Serial.print(" dB | Est. Device: ");
  Serial.println(estimatedDeviceId);
}

int estimateDeviceId(int rssi) {
  // Simple device identification based on RSSI
  // You can enhance this with more sophisticated methods
  if (rssi > -50) {
    return 1; // Very close device
  } else if (rssi > -70) {
    return 2; // Medium distance device
  } else if (rssi > -90) {
    return 3; // Far device
  } else {
    return 4; // Very far device
  }
}

void sendHeartbeat() {
  Serial.print("HEARTBEAT,");
  Serial.print(millis());
  Serial.print(",");
  Serial.print(packetCount);
  Serial.print(",");
  Serial.println("RECEIVER_ACTIVE");
}
