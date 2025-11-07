-- Sample Data for Maritime Emergency Response System
-- This script populates the database with test data for development and testing

USE mers_db;

-- Insert sample users
INSERT INTO users (username, email, password_hash, full_name, role, is_active, created_at) VALUES
('admin', 'admin@mers.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Administrator', 'admin', 1, NOW()),
('operator1', 'operator1@mers.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'John Smith', 'operator', 1, NOW()),
('captain1', 'captain1@mers.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Captain Johnson', 'captain', 1, NOW()),
('coastguard1', 'cg1@mers.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Lt. Commander Davis', 'coast_guard', 1, NOW());

-- Insert sample vessels
INSERT INTO vessels (vessel_name, mmsi, imo, call_sign, vessel_type, length, width, draft, captain_name, owner_company, contact_email, contact_phone, is_active, created_at) VALUES
('Atlantic Explorer', '123456789', '9876543', 'ATLX1', 'cargo', 180.5, 25.2, 8.5, 'Captain Anderson', 'Atlantic Shipping Co.', 'captain@atlantic.com', '+1-555-0101', 1, NOW()),
('Pacific Star', '987654321', '1234567', 'PACS1', 'tanker', 220.0, 32.0, 12.0, 'Captain Rodriguez', 'Pacific Maritime Ltd.', 'captain@pacific.com', '+1-555-0102', 1, NOW()),
('Ocean Breeze', '456789123', '7654321', 'OBRZ1', 'passenger', 150.0, 20.0, 6.5, 'Captain Thompson', 'Ocean Cruise Lines', 'captain@ocean.com', '+1-555-0103', 1, NOW()),
('Harbor Guardian', '789123456', '3456789', 'HGRD1', 'patrol', 45.0, 8.0, 2.5, 'Lt. Wilson', 'Coast Guard Station', 'wilson@coastguard.gov', '+1-555-0104', 1, NOW()),
('Fishing Fortune', '321654987', '9876543', 'FISH1', 'fishing', 35.0, 7.5, 3.0, 'Captain Murphy', 'Fortune Fisheries', 'murphy@fortune.com', '+1-555-0105', 1, NOW());

-- Insert sample vessel positions (recent positions for active vessels)
INSERT INTO vessel_positions (vessel_id, latitude, longitude, speed, heading, altitude, course, timestamp, source) VALUES
(1, 40.7589, -73.9851, 12.5, 045, 0, 045, DATE_SUB(NOW(), INTERVAL 5 MINUTE), 'AIS'),
(1, 40.7612, -73.9823, 12.8, 047, 0, 047, DATE_SUB(NOW(), INTERVAL 3 MINUTE), 'AIS'),
(1, 40.7635, -73.9795, 13.1, 049, 0, 049, NOW(), 'AIS'),

(2, 40.6892, -74.0445, 8.2, 180, 0, 180, DATE_SUB(NOW(), INTERVAL 8 MINUTE), 'AIS'),
(2, 40.6865, -74.0445, 8.5, 180, 0, 180, DATE_SUB(NOW(), INTERVAL 5 MINUTE), 'AIS'),
(2, 40.6838, -74.0445, 8.8, 180, 0, 180, NOW(), 'AIS'),

(3, 40.7505, -73.9934, 15.0, 270, 0, 270, DATE_SUB(NOW(), INTERVAL 10 MINUTE), 'GPS'),
(3, 40.7505, -73.9967, 14.8, 270, 0, 270, DATE_SUB(NOW(), INTERVAL 7 MINUTE), 'GPS'),
(3, 40.7505, -74.0000, 15.2, 270, 0, 270, NOW(), 'GPS'),

(4, 40.7282, -74.0776, 25.0, 090, 0, 090, DATE_SUB(NOW(), INTERVAL 2 MINUTE), 'AIS'),
(4, 40.7282, -74.0745, 24.5, 090, 0, 090, NOW(), 'AIS'),

(5, 40.8176, -73.7004, 6.5, 315, 0, 315, DATE_SUB(NOW(), INTERVAL 15 MINUTE), 'GPS'),
(5, 40.8195, -73.7023, 6.8, 315, 0, 315, NOW(), 'GPS');

-- Insert sample incidents
INSERT INTO incidents (vessel_id, incident_type, severity, title, description, latitude, longitude, reported_by, status, created_at) VALUES
(2, 'mechanical_failure', 'high', 'Engine Malfunction', 'Main engine experiencing overheating issues. Vessel reducing speed and requesting assistance.', 40.6838, -74.0445, 2, 'in_progress', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(3, 'weather', 'medium', 'Heavy Weather Encounter', 'Vessel encountering rough seas and strong winds. All passengers secured.', 40.7505, -74.0000, 3, 'open', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
(1, 'navigation', 'low', 'Minor Course Deviation', 'Vessel deviated from planned route due to traffic. Back on course.', 40.7635, -73.9795, 1, 'resolved', DATE_SUB(NOW(), INTERVAL 30 MINUTE));

-- Insert sample alerts
INSERT INTO alerts (alert_type, priority, title, message, vessel_id, incident_id, created_by, status, created_at) VALUES
('emergency', 'critical', 'Engine Failure Alert', 'Pacific Star reporting main engine failure. Immediate assistance required.', 2, 1, 1, 'pending', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
('weather', 'high', 'Storm Warning', 'Severe weather conditions detected in shipping lanes. All vessels advised to exercise caution.', NULL, NULL, 1, 'acknowledged', DATE_SUB(NOW(), INTERVAL 3 HOUR)),
('navigation', 'medium', 'Traffic Congestion', 'Heavy vessel traffic reported in harbor approach. Delays expected.', NULL, NULL, 2, 'resolved', DATE_SUB(NOW(), INTERVAL 1 HOUR)),
('safety', 'high', 'Search and Rescue', 'Coast Guard vessel Harbor Guardian dispatched for assistance mission.', 4, NULL, 4, 'in_progress', DATE_SUB(NOW(), INTERVAL 45 MINUTE));

-- Insert sample communications
INSERT INTO communications (sender_id, receiver_id, vessel_id, message_type, subject, message, priority, status, created_at) VALUES
(2, 1, 2, 'emergency', 'Engine Failure Report', 'Main engine has failed. We are dead in the water at position 40.6838, -74.0445. Requesting immediate assistance.', 'high', 'sent', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(1, 2, 2, 'response', 'Re: Engine Failure Report', 'Coast Guard has been notified. Assistance vessel dispatched to your location. ETA 45 minutes.', 'high', 'delivered', DATE_SUB(NOW(), INTERVAL 1 HOUR, 45 MINUTE)),
(4, 1, 4, 'status', 'SAR Mission Update', 'Harbor Guardian en route to assist Pacific Star. Current position 40.7282, -74.0745. ETA 30 minutes.', 'medium', 'read', DATE_SUB(NOW(), INTERVAL 45 MINUTE)),
(3, 1, 3, 'weather', 'Weather Report', 'Encountering 15-20 knot winds and 6-8 foot seas. All passengers secure. Continuing to destination.', 'medium', 'sent', DATE_SUB(NOW(), INTERVAL 1 HOUR));

-- Insert sample geofences
INSERT INTO geofences (name, description, geofence_type, coordinates, is_active, created_by, created_at) VALUES
('Harbor Restricted Zone', 'No entry zone around harbor infrastructure', 'restricted', 'POLYGON((-74.0500 40.7000, -74.0300 40.7000, -74.0300 40.7200, -74.0500 40.7200, -74.0500 40.7000))', 1, 1, NOW()),
('Shipping Lane Alpha', 'Main shipping channel - speed limit 10 knots', 'speed_limit', 'POLYGON((-74.1000 40.6500, -73.9000 40.6500, -73.9000 40.6700, -74.1000 40.6700, -74.1000 40.6500))', 1, 1, NOW()),
('Emergency Response Zone', 'Priority area for emergency vessels', 'emergency', 'POLYGON((-74.0800 40.7200, -74.0600 40.7200, -74.0600 40.7400, -74.0800 40.7400, -74.0800 40.7200))', 1, 1, NOW());

-- Insert sample safety tips
INSERT INTO safety_tips (category, title, content, priority, is_active, created_by, created_at) VALUES
('navigation', 'Collision Avoidance', 'Always maintain proper lookout and use radar in reduced visibility conditions. Follow COLREGS rules for right of way.', 'high', 1, 1, NOW()),
('emergency', 'Man Overboard Procedure', 'Immediately throw life ring, sound alarm, mark GPS position, and execute Williamson turn. Notify Coast Guard immediately.', 'critical', 1, 1, NOW()),
('weather', 'Heavy Weather Operations', 'Reduce speed, secure all loose items, ensure all personnel wear life jackets, and consider seeking shelter.', 'high', 1, 1, NOW()),
('mechanical', 'Engine Room Fire', 'Activate CO2 system, evacuate engine room, seal ventilation, and prepare abandon ship procedures if necessary.', 'critical', 1, 1, NOW()),
('communication', 'Radio Procedures', 'Use proper maritime radio protocols. Channel 16 for emergencies, Channel 13 for bridge-to-bridge communication.', 'medium', 1, 1, NOW());

-- Insert sample system configuration
INSERT INTO system_config (config_key, config_value, description, created_at, updated_at) VALUES
('alert_retention_days', '90', 'Number of days to retain alert records', NOW(), NOW()),
('position_update_interval', '30', 'Vessel position update interval in seconds', NOW(), NOW()),
('emergency_contact_email', 'emergency@mers.com', 'Primary emergency contact email', NOW(), NOW()),
('system_timezone', 'UTC', 'System default timezone', NOW(), NOW()),
('max_vessels_per_user', '50', 'Maximum number of vessels a user can monitor', NOW(), NOW());

-- Insert sample audit log entries
INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent, created_at) VALUES
(1, 'CREATE', 'vessels', 1, NULL, '{"vessel_name":"Atlantic Explorer","mmsi":"123456789"}', '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'UPDATE', 'incidents', 1, '{"status":"open"}', '{"status":"in_progress"}', '192.168.1.101', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(1, 'CREATE', 'alerts', 1, NULL, '{"alert_type":"emergency","priority":"critical"}', '192.168.1.100', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', DATE_SUB(NOW(), INTERVAL 2 HOUR));

COMMIT;
