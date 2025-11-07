-- Maritime Emergency Response System Database Schema
-- Created: 2025-10-09
-- Version: 1.0

CREATE DATABASE IF NOT EXISTS mers_db;
USE mers_db;

-- Users and Authentication
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'operator', 'captain', 'coast_guard', 'port_authority') NOT NULL,
    organization VARCHAR(100),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_username (username),
    INDEX idx_email (email)
);

-- Vessels Information
CREATE TABLE vessels (
    vessel_id INT PRIMARY KEY AUTO_INCREMENT,
    imo_number VARCHAR(20) UNIQUE,
    vessel_name VARCHAR(100) NOT NULL,
    call_sign VARCHAR(20),
    mmsi VARCHAR(20) UNIQUE,
    vessel_type ENUM('cargo', 'passenger', 'tanker', 'fishing', 'military', 'pleasure', 'other') NOT NULL,
    flag_state VARCHAR(50),
    gross_tonnage DECIMAL(10,2),
    length DECIMAL(8,2),
    beam DECIMAL(8,2),
    draft DECIMAL(6,2),
    owner_company VARCHAR(100),
    captain_name VARCHAR(100),
    emergency_contact VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_imo (imo_number),
    INDEX idx_mmsi (mmsi),
    INDEX idx_vessel_type (vessel_type)
);

-- Real-time Vessel Positions
CREATE TABLE vessel_positions (
    position_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    vessel_id INT NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    speed_knots DECIMAL(5,2),
    course_degrees DECIMAL(5,2),
    heading_degrees DECIMAL(5,2),
    navigation_status ENUM('under_way', 'anchored', 'not_under_command', 'restricted_maneuverability', 'constrained_by_draft', 'moored', 'aground', 'fishing', 'under_way_sailing') DEFAULT 'under_way',
    timestamp TIMESTAMP NOT NULL,
    data_source ENUM('gps', 'ais', 'manual') DEFAULT 'gps',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vessel_id) REFERENCES vessels(vessel_id) ON DELETE CASCADE,
    INDEX idx_vessel_timestamp (vessel_id, timestamp),
    INDEX idx_position (latitude, longitude),
    INDEX idx_timestamp (timestamp)
);

-- Geofencing Zones
CREATE TABLE geofence_zones (
    zone_id INT PRIMARY KEY AUTO_INCREMENT,
    zone_name VARCHAR(100) NOT NULL,
    zone_type ENUM('restricted', 'hazardous', 'port', 'anchorage', 'traffic_separation', 'military') NOT NULL,
    description TEXT,
    coordinates JSON NOT NULL, -- Polygon coordinates
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(user_id),
    INDEX idx_zone_type (zone_type),
    INDEX idx_active (is_active)
);

-- Emergency Incidents
CREATE TABLE incidents (
    incident_id INT PRIMARY KEY AUTO_INCREMENT,
    incident_number VARCHAR(20) UNIQUE NOT NULL,
    vessel_id INT,
    incident_type ENUM('collision', 'grounding', 'fire', 'flooding', 'man_overboard', 'medical_emergency', 'mechanical_failure', 'piracy', 'weather', 'other') NOT NULL,
    severity ENUM('low', 'medium', 'high', 'critical') NOT NULL,
    status ENUM('reported', 'acknowledged', 'responding', 'resolved', 'closed') DEFAULT 'reported',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    description TEXT NOT NULL,
    reported_by INT,
    assigned_to INT,
    occurred_at TIMESTAMP NOT NULL,
    reported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    weather_conditions TEXT,
    casualties INT DEFAULT 0,
    damage_assessment TEXT,
    response_actions TEXT,
    lessons_learned TEXT,
    FOREIGN KEY (vessel_id) REFERENCES vessels(vessel_id),
    FOREIGN KEY (reported_by) REFERENCES users(user_id),
    FOREIGN KEY (assigned_to) REFERENCES users(user_id),
    INDEX idx_incident_number (incident_number),
    INDEX idx_incident_type (incident_type),
    INDEX idx_severity (severity),
    INDEX idx_status (status),
    INDEX idx_occurred_at (occurred_at)
);

-- Emergency Alerts
CREATE TABLE alerts (
    alert_id INT PRIMARY KEY AUTO_INCREMENT,
    incident_id INT,
    vessel_id INT,
    alert_type ENUM('emergency', 'warning', 'information', 'test') NOT NULL,
    priority ENUM('low', 'normal', 'high', 'urgent') NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    triggered_by ENUM('automatic', 'manual', 'system') NOT NULL,
    triggered_by_user INT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    radius_km DECIMAL(8,2) DEFAULT 10.0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL,
    acknowledged_at TIMESTAMP NULL,
    FOREIGN KEY (incident_id) REFERENCES incidents(incident_id),
    FOREIGN KEY (vessel_id) REFERENCES vessels(vessel_id),
    FOREIGN KEY (triggered_by_user) REFERENCES users(user_id),
    INDEX idx_alert_type (alert_type),
    INDEX idx_priority (priority),
    INDEX idx_active (is_active),
    INDEX idx_created_at (created_at)
);

-- Alert Recipients and Notifications
CREATE TABLE alert_notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    alert_id INT NOT NULL,
    recipient_type ENUM('user', 'vessel', 'organization', 'broadcast') NOT NULL,
    recipient_id INT,
    notification_method ENUM('email', 'sms', 'push', 'radio', 'in_app') NOT NULL,
    recipient_address VARCHAR(255),
    status ENUM('pending', 'sent', 'delivered', 'failed', 'acknowledged') DEFAULT 'pending',
    sent_at TIMESTAMP NULL,
    delivered_at TIMESTAMP NULL,
    acknowledged_at TIMESTAMP NULL,
    error_message TEXT,
    FOREIGN KEY (alert_id) REFERENCES alerts(alert_id) ON DELETE CASCADE,
    INDEX idx_alert_status (alert_id, status),
    INDEX idx_recipient (recipient_type, recipient_id),
    INDEX idx_method (notification_method)
);

-- Communication Messages
CREATE TABLE communications (
    message_id INT PRIMARY KEY AUTO_INCREMENT,
    incident_id INT,
    sender_id INT NOT NULL,
    sender_type ENUM('user', 'vessel', 'system') NOT NULL,
    recipient_type ENUM('user', 'vessel', 'broadcast', 'group') NOT NULL,
    recipient_id INT,
    message_type ENUM('text', 'voice', 'file', 'emergency') NOT NULL,
    subject VARCHAR(200),
    content TEXT NOT NULL,
    file_path VARCHAR(500),
    priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
    is_emergency BOOLEAN DEFAULT FALSE,
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP NULL,
    FOREIGN KEY (incident_id) REFERENCES incidents(incident_id),
    FOREIGN KEY (sender_id) REFERENCES users(user_id),
    INDEX idx_incident (incident_id),
    INDEX idx_sender (sender_id),
    INDEX idx_recipient (recipient_type, recipient_id),
    INDEX idx_sent_at (sent_at),
    INDEX idx_emergency (is_emergency)
);

-- Safety Tips and Procedures
CREATE TABLE safety_tips (
    tip_id INT PRIMARY KEY AUTO_INCREMENT,
    category ENUM('navigation', 'emergency_response', 'weather', 'equipment', 'communication', 'regulatory', 'general') NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    applicable_vessel_types SET('cargo', 'passenger', 'tanker', 'fishing', 'military', 'pleasure', 'other'),
    severity_context ENUM('low', 'medium', 'high', 'critical'),
    incident_type_context ENUM('collision', 'grounding', 'fire', 'flooding', 'man_overboard', 'medical_emergency', 'mechanical_failure', 'piracy', 'weather', 'other'),
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(user_id),
    INDEX idx_category (category),
    INDEX idx_active (is_active)
);

-- System Configuration
CREATE TABLE system_config (
    config_id INT PRIMARY KEY AUTO_INCREMENT,
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value TEXT NOT NULL,
    description TEXT,
    data_type ENUM('string', 'integer', 'float', 'boolean', 'json') DEFAULT 'string',
    is_editable BOOLEAN DEFAULT TRUE,
    updated_by INT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by) REFERENCES users(user_id),
    INDEX idx_config_key (config_key)
);

-- Audit Log
CREATE TABLE audit_log (
    log_id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(50),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    INDEX idx_user_action (user_id, action),
    INDEX idx_table_record (table_name, record_id),
    INDEX idx_created_at (created_at)
);

-- Insert default system configuration
INSERT INTO system_config (config_key, config_value, description, data_type) VALUES
('alert_radius_default', '10.0', 'Default alert radius in kilometers', 'float'),
('position_update_interval', '30', 'Position update interval in seconds', 'integer'),
('emergency_escalation_time', '300', 'Time in seconds before escalating unacknowledged emergencies', 'integer'),
('max_speed_alert_threshold', '25.0', 'Maximum speed threshold for alerts in knots', 'float'),
('geofence_buffer_distance', '0.5', 'Buffer distance for geofence violations in kilometers', 'float'),
('system_timezone', 'UTC', 'System default timezone', 'string'),
('notification_retry_attempts', '3', 'Number of retry attempts for failed notifications', 'integer'),
('data_retention_days', '2555', 'Data retention period in days (7 years)', 'integer');

-- Insert sample safety tips
INSERT INTO safety_tips (category, title, content, applicable_vessel_types, created_by) VALUES
('emergency_response', 'Man Overboard Response', 'Immediately throw a life ring, sound the alarm, mark GPS position, execute Williamson turn, and notify coast guard.', 'cargo,passenger,tanker,fishing,pleasure', 1),
('navigation', 'Collision Avoidance', 'Maintain proper lookout, use radar effectively, follow COLREGS, and take early decisive action to avoid collision.', 'cargo,passenger,tanker,fishing,pleasure,other', 1),
('weather', 'Heavy Weather Navigation', 'Reduce speed, secure all loose items, monitor weather updates, consider shelter, and ensure crew safety.', 'cargo,passenger,tanker,fishing,pleasure', 1),
('communication', 'Emergency Communication Protocol', 'Use Channel 16 for distress, provide vessel details, location, nature of emergency, and number of persons on board.', 'cargo,passenger,tanker,fishing,pleasure,other', 1),
('equipment', 'Safety Equipment Check', 'Regularly inspect life jackets, fire extinguishers, flares, EPIRB, and communication equipment for proper operation.', 'cargo,passenger,tanker,fishing,pleasure,other', 1);
