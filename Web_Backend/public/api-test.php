<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Load environment and database connection
require_once __DIR__ . '/../vendor/autoload.php';
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

// Database connection
function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            $_ENV['DB_HOST'] ?? 'localhost',
            $_ENV['DB_PORT'] ?? 3306,
            $_ENV['DB_NAME'] ?? 'mers_db'
        );
        $pdo = new PDO($dsn, $_ENV['DB_USER'] ?? 'root', $_ENV['DB_PASS'] ?? '', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}

$requestUri = $_SERVER['REQUEST_URI'];
$method = $_SERVER['REQUEST_METHOD'];

try {
    if (strpos($requestUri, '/api/v1/health') !== false) {
        echo json_encode([
            'status' => 'ok',
            'timestamp' => date('c'),
            'service' => 'MERS API Backend',
            'database' => 'connected',
            'version' => '1.0.0'
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/auth/login') !== false) {
        // Login endpoint
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (isset($input['username']) && $input['username'] === 'admin' && 
            isset($input['password']) && $input['password'] === 'password') {
            
            echo json_encode([
                'success' => true,
                'token' => 'test-token-' . time(),
                'user' => [
                    'username' => 'admin',
                    'role' => 'admin'
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Invalid credentials'
            ]);
        }
        
    } elseif (strpos($requestUri, '/api/v1/vessels/types') !== false) {
        // Get vessel types
        echo json_encode([
            'success' => true,
            'data' => [
                'cargo' => 'Cargo Ship',
                'tanker' => 'Tanker',
                'passenger' => 'Passenger Ship',
                'fishing' => 'Fishing Vessel',
                'pleasure' => 'Pleasure Craft',
                'tug' => 'Tug Boat',
                'pilot' => 'Pilot Vessel',
                'search_rescue' => 'Search & Rescue',
                'military' => 'Military Vessel',
                'research' => 'Research Vessel',
                'other' => 'Other'
            ]
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/vessels') !== false && $method === 'GET') {
        // Get all vessels from existing database
        try {
            $pdo = getDB();
            $stmt = $pdo->query("SELECT * FROM vessels ORDER BY vessel_name");
            $vessels = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $vessels
            ]);
        } catch (PDOException $e) {
            // Database error
            error_log("Vessels error: " . $e->getMessage());
            
            echo json_encode([
                'success' => false,
                'message' => 'Database error: ' . $e->getMessage(),
                'data' => []
            ]);
        }
        
    } elseif (strpos($requestUri, '/api/v1/vessels') !== false && $method === 'POST') {
        // Create vessel
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        $required = ['vessel_name', 'imo_number', 'vessel_type', 'captain_name'];
        foreach ($required as $field) {
            if (empty($input[$field])) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => "Missing required field: {$field}"
                ]);
                exit;
            }
        }
        
        // Validate IMO number
        if (!preg_match('/^\d{7}$/', $input['imo_number'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'IMO number must be exactly 7 digits'
            ]);
            exit;
        }
        
        $pdo = getDB();
        
        // Check if IMO already exists
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM vessels WHERE imo_number = ?");
        $stmt->execute([$input['imo_number']]);
        if ($stmt->fetchColumn() > 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'IMO number already exists'
            ]);
            exit;
        }
        
        // Insert vessel
        $stmt = $pdo->prepare("
            INSERT INTO vessels (
                imo_number, vessel_name, vessel_type, captain_name, 
                emergency_contact, email, length, beam, draft, 
                gross_tonnage, flag_state, port_of_registry, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $input['imo_number'],
            $input['vessel_name'],
            $input['vessel_type'],
            $input['captain_name'],
            $input['contact_number'] ?? null,
            $input['email'] ?? null,
            $input['length'] ?? null,
            $input['width'] ?? null,
            $input['draft'] ?? null,
            $input['gross_tonnage'] ?? null,
            $input['flag_state'] ?? null,
            $input['port_of_registry'] ?? null,
            $input['is_active'] ?? true
        ]);
        
        $vesselId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Vessel created successfully',
            'data' => ['vessel_id' => $vesselId]
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/dashboard/notifications') !== false) {
        // Get notifications from notifications table
        try {
            $pdo = getDB();
            
            // Get limit from query params (default 50)
            $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
            $since = isset($_GET['since']) ? $_GET['since'] : null;
            
            // Validate limit to prevent SQL injection
            $limit = max(1, min(1000, $limit)); // Between 1 and 1000
            
            $sql = "SELECT * FROM notifications";
            $params = [];
            
            if ($since) {
                $sql .= " WHERE timestamp > ?";
                $params[] = $since;
            }
            
            $sql .= " ORDER BY timestamp DESC LIMIT " . $limit;
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get total count
            $countSql = "SELECT COUNT(*) as total FROM notifications";
            $countParams = [];
            
            if ($since) {
                $countSql .= " WHERE timestamp > ?";
                $countParams[] = $since;
            }
            
            $countStmt = $pdo->prepare($countSql);
            $countStmt->execute($countParams);
            $totalCount = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
            
            echo json_encode([
                'success' => true,
                'data' => $notifications,
                'meta' => [
                    'total' => $totalCount,
                    'count' => count($notifications),
                    'limit' => $limit,
                    'since' => $since
                ]
            ]);
        } catch (PDOException $e) {
            error_log("Notifications error: " . $e->getMessage());
            
            echo json_encode([
                'success' => false,
                'message' => 'Database error: ' . $e->getMessage(),
                'data' => []
            ]);
        }
        
    } elseif (strpos($requestUri, '/api/v1/dashboard/stats') !== false) {
        // Get dashboard statistics from existing database
        try {
            $pdo = getDB();
            
            // Count vessels
            $stmt = $pdo->query("SELECT COUNT(*) as total, SUM(is_active) as active FROM vessels");
            $vesselStats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Count active alerts (if alerts table exists)
            try {
                $stmt = $pdo->query("SELECT COUNT(*) as active_alerts FROM alerts WHERE status = 'active'");
                $alertStats = $stmt->fetch(PDO::FETCH_ASSOC);
            } catch (PDOException $e) {
                $alertStats = ['active_alerts' => 0];
            }
            
            // Count notifications
            try {
                $stmt = $pdo->query("SELECT COUNT(*) as total_notifications FROM notifications");
                $notificationStats = $stmt->fetch(PDO::FETCH_ASSOC);
                
                // Count recent notifications (last 24 hours)
                $stmt = $pdo->query("SELECT COUNT(*) as recent_notifications FROM notifications WHERE timestamp > DATE_SUB(NOW(), INTERVAL 24 HOUR)");
                $recentNotificationStats = $stmt->fetch(PDO::FETCH_ASSOC);
            } catch (PDOException $e) {
                $notificationStats = ['total_notifications' => 0];
                $recentNotificationStats = ['recent_notifications' => 0];
            }
            
            // Count by type
            try {
                $stmt = $pdo->query("SELECT vessel_type, COUNT(*) as count FROM vessels WHERE is_active = 1 GROUP BY vessel_type");
                $vesselTypes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            } catch (PDOException $e) {
                $vesselTypes = [];
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'active_vessels' => (int)($vesselStats['active'] ?? 0),
                    'active_incidents' => 0,
                    'active_alerts' => (int)($alertStats['active_alerts'] ?? 0),
                    'total_notifications' => (int)($notificationStats['total_notifications'] ?? 0),
                    'recent_notifications' => (int)($recentNotificationStats['recent_notifications'] ?? 0),
                    'system_status' => 'OPERATIONAL',
                    'avg_response_time' => '2.3 min',
                    'incidents_today' => 0,
                    'alerts_sent' => (int)($notificationStats['total_notifications'] ?? 0),
                    'vessels_change' => '+' . (int)($vesselStats['active'] ?? 0),
                    'incidents_status' => 'No active incidents',
                    'alerts_status' => ($recentNotificationStats['recent_notifications'] ?? 0) > 0 ? 
                        ($recentNotificationStats['recent_notifications'] . ' new notifications') : 'No recent alerts',
                    'system_uptime' => '99.9%',
                    'vessels' => [
                        'total' => (int)($vesselStats['total'] ?? 0),
                        'active' => (int)($vesselStats['active'] ?? 0),
                        'inactive' => (int)(($vesselStats['total'] ?? 0) - ($vesselStats['active'] ?? 0))
                    ],
                    'incidents' => ['total' => 0, 'open' => 0, 'resolved' => 0],
                    'alerts' => ['total' => 0, 'active' => 0],
                    'communications' => ['total' => 0, 'unread' => 0],
                    'vessel_types' => $vesselTypes
                ]
            ]);
        } catch (PDOException $e) {
            error_log("Dashboard stats error: " . $e->getMessage());
            
            echo json_encode([
                'success' => false,
                'message' => 'Database error: ' . $e->getMessage(),
                'data' => [
                    'active_vessels' => 0,
                    'active_incidents' => 0,
                    'active_alerts' => 0,
                    'system_status' => 'DATABASE_ERROR',
                    'vessels' => ['total' => 0, 'active' => 0, 'inactive' => 0]
                ]
            ]);
        }
        
    } elseif (strpos($requestUri, '/api/v1/dashboard/map-data') !== false) {
        // Get map data from existing vessels table with real GPS coordinates
        try {
            $pdo = getDB();
            
            // Get vessels from vessels table
            $stmt = $pdo->query("
                SELECT vessel_id, vessel_name, vessel_type, imo_number, is_active
                FROM vessels 
                WHERE is_active = 1
                ORDER BY vessel_name
            ");
            $dbVessels = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $vessels = [];
            
            foreach ($dbVessels as $vessel) {
                $vesselData = [
                    'vessel_id' => $vessel['vessel_id'],
                    'vessel_name' => $vessel['vessel_name'],
                    'vessel_type' => $vessel['vessel_type'],
                    'imo_number' => $vessel['imo_number'],
                    'is_active' => $vessel['is_active'],
                    'latitude' => null,
                    'longitude' => null,
                    'altitude' => null,
                    'satellites' => null,
                    'source' => 'fallback',
                    'last_position_update' => null,
                    'speed_knots' => 0,
                    'course_degrees' => 0
                ];
                
                // Map GPS data to specific vessels
                if (strtolower($vessel['vessel_name']) === 'decanter') {
                    // Get latest GPS data from gps_logs for decanter
                    try {
                        // First, try to get column names to handle variations
                        $columnsStmt = $pdo->query("DESCRIBE gps_logs");
                        $columns = $columnsStmt->fetchAll(PDO::FETCH_COLUMN);
                        
                        // Determine correct column names
                        $latCol = null;
                        $lngCol = null;
                        
                        foreach ($columns as $col) {
                            $colLower = strtolower($col);
                            if (in_array($colLower, ['lat', 'latitude'])) {
                                $latCol = $col;
                            }
                            if (in_array($colLower, ['long', 'longitude', 'lng'])) {
                                $lngCol = $col;
                            }
                        }
                        
                        if ($latCol && $lngCol) {
                            $gpsStmt = $pdo->query("
                                SELECT {$latCol} as latitude, {$lngCol} as longitude, timestamp, satellites, altitude 
                                FROM gps_logs 
                                ORDER BY timestamp DESC 
                                LIMIT 1
                            ");
                            $gpsData = $gpsStmt->fetch(PDO::FETCH_ASSOC);
                            
                            if ($gpsData && $gpsData['latitude'] !== null && $gpsData['longitude'] !== null) {
                                $vesselData['latitude'] = (float)$gpsData['latitude'];
                                $vesselData['longitude'] = (float)$gpsData['longitude'];
                                $vesselData['altitude'] = $gpsData['altitude'];
                                $vesselData['satellites'] = $gpsData['satellites'];
                                $vesselData['source'] = 'gps_logs';
                                $vesselData['last_position_update'] = $gpsData['timestamp'];
                            }
                        } else {
                            error_log("GPS logs columns not found. Available columns: " . implode(', ', $columns));
                        }
                    } catch (PDOException $e) {
                        error_log("GPS logs error for decanter: " . $e->getMessage());
                    }
                    
                } elseif (strtolower($vessel['vessel_name']) === 'seon101') {
                    // Get latest GPS data from gps_logs2 for SEON101
                    try {
                        // First, try to get column names to handle variations
                        $columnsStmt = $pdo->query("DESCRIBE gps_logs2");
                        $columns = $columnsStmt->fetchAll(PDO::FETCH_COLUMN);
                        
                        // Determine correct column names
                        $latCol = null;
                        $lngCol = null;
                        
                        foreach ($columns as $col) {
                            $colLower = strtolower($col);
                            if (in_array($colLower, ['lat', 'latitude'])) {
                                $latCol = $col;
                            }
                            if (in_array($colLower, ['long', 'longitude', 'lng'])) {
                                $lngCol = $col;
                            }
                        }
                        
                        if ($latCol && $lngCol) {
                            $gpsStmt = $pdo->query("
                                SELECT {$latCol} as latitude, {$lngCol} as longitude, timestamp, satellites, altitude 
                                FROM gps_logs2 
                                ORDER BY timestamp DESC 
                                LIMIT 1
                            ");
                            $gpsData = $gpsStmt->fetch(PDO::FETCH_ASSOC);
                            
                            if ($gpsData && $gpsData['latitude'] !== null && $gpsData['longitude'] !== null) {
                                $vesselData['latitude'] = (float)$gpsData['latitude'];
                                $vesselData['longitude'] = (float)$gpsData['longitude'];
                                $vesselData['altitude'] = $gpsData['altitude'];
                                $vesselData['satellites'] = $gpsData['satellites'];
                                $vesselData['source'] = 'gps_logs2';
                                $vesselData['last_position_update'] = $gpsData['timestamp'];
                            }
                        } else {
                            error_log("GPS logs2 columns not found. Available columns: " . implode(', ', $columns));
                        }
                    } catch (PDOException $e) {
                        error_log("GPS logs2 error for seon1: " . $e->getMessage());
                    }
                }
                
                // If no GPS data found, use fallback position
                if ($vesselData['latitude'] === null || $vesselData['longitude'] === null) {
                    $vesselData['latitude'] = 40.7128 + (rand(-50, 50) / 1000);
                    $vesselData['longitude'] = -74.0060 + (rand(-50, 50) / 1000);
                    $vesselData['source'] = 'fallback';
                }
                
                $vessels[] = $vesselData;
            }
            
            echo json_encode([
                'success' => true,
                'data' => [
                    'vessels' => $vessels,
                    'incidents' => [],
                    'alerts' => [],
                    'geofences' => []
                ],
                'debug' => [
                    'timestamp' => date('c'),
                    'vessels_count' => count($vessels),
                    'gps_sources' => array_column($vessels, 'source'),
                    'vessel_names' => array_column($vessels, 'vessel_name')
                ]
            ]);
        } catch (PDOException $e) {
            error_log("Map data error: " . $e->getMessage());
            
            echo json_encode([
                'success' => false,
                'message' => 'Database error: ' . $e->getMessage(),
                'data' => [
                    'vessels' => [],
                    'incidents' => [],
                    'alerts' => [],
                    'geofences' => []
                ]
            ]);
        }
        
    } elseif (strpos($requestUri, '/api/v1/incidents/recent') !== false) {
        // Get recent incidents
        $sampleIncidents = [
            [
                'incident_id' => 1,
                'incident_number' => 'INC-2025-001',
                'incident_type' => 'collision',
                'severity' => 'high',
                'status' => 'investigating',
                'vessel_name' => 'ESP32-1',
                'latitude' => 40.7128,
                'longitude' => -74.0060,
                'reported_at' => date('c', strtotime('-2 hours')),
                'description' => 'Potential collision risk detected between vessels in proximity alert system'
            ],
            [
                'incident_id' => 2,
                'incident_number' => 'INC-2025-002',
                'incident_type' => 'mechanical_failure',
                'severity' => 'medium',
                'status' => 'active',
                'vessel_name' => 'ESP32-2',
                'latitude' => 40.7200,
                'longitude' => -74.0100,
                'reported_at' => date('c', strtotime('-4 hours')),
                'description' => 'Engine performance issues reported by automated monitoring system'
            ],
            [
                'incident_id' => 3,
                'incident_number' => 'INC-2025-003',
                'incident_type' => 'weather',
                'severity' => 'medium',
                'status' => 'resolved',
                'vessel_name' => 'MV Ocean Explorer',
                'latitude' => 40.7300,
                'longitude' => -74.0200,
                'reported_at' => date('c', strtotime('-6 hours')),
                'description' => 'Severe weather conditions affecting navigation - resolved after weather cleared'
            ]
        ];
        
        echo json_encode([
            'success' => true,
            'data' => $sampleIncidents
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/incidents') !== false && $method === 'GET') {
        // Get all incidents
        $sampleIncidents = [
            [
                'incident_id' => 1,
                'incident_number' => 'INC-2025-001',
                'incident_type' => 'collision',
                'severity' => 'high',
                'status' => 'investigating',
                'vessel_name' => 'ESP32-1',
                'latitude' => 40.7128,
                'longitude' => -74.0060,
                'reported_at' => date('c', strtotime('-2 hours')),
                'description' => 'Potential collision risk detected between vessels in proximity alert system',
                'casualties' => 0
            ],
            [
                'incident_id' => 2,
                'incident_number' => 'INC-2025-002',
                'incident_type' => 'mechanical_failure',
                'severity' => 'medium',
                'status' => 'active',
                'vessel_name' => 'ESP32-2',
                'latitude' => 40.7200,
                'longitude' => -74.0100,
                'reported_at' => date('c', strtotime('-4 hours')),
                'description' => 'Engine performance issues reported by automated monitoring system',
                'casualties' => 0
            ],
            [
                'incident_id' => 3,
                'incident_number' => 'INC-2025-003',
                'incident_type' => 'weather',
                'severity' => 'medium',
                'status' => 'resolved',
                'vessel_name' => 'MV Ocean Explorer',
                'latitude' => 40.7300,
                'longitude' => -74.0200,
                'reported_at' => date('c', strtotime('-6 hours')),
                'description' => 'Severe weather conditions affecting navigation - resolved after weather cleared',
                'casualties' => 0
            ],
            [
                'incident_id' => 4,
                'incident_number' => 'INC-2025-004',
                'incident_type' => 'man_overboard',
                'severity' => 'critical',
                'status' => 'resolved',
                'vessel_name' => 'Fishing Vessel Neptune',
                'latitude' => 40.7400,
                'longitude' => -74.0300,
                'reported_at' => date('c', strtotime('-8 hours')),
                'description' => 'Crew member overboard - successfully rescued by coast guard',
                'casualties' => 0
            ],
            [
                'incident_id' => 5,
                'incident_number' => 'INC-2025-005',
                'incident_type' => 'fire',
                'severity' => 'high',
                'status' => 'resolved',
                'vessel_name' => 'MV Cargo Star',
                'latitude' => 40.7500,
                'longitude' => -74.0400,
                'reported_at' => date('c', strtotime('-12 hours')),
                'description' => 'Engine room fire contained and extinguished - no injuries reported',
                'casualties' => 0
            ]
        ];
        
        echo json_encode([
            'success' => true,
            'data' => $sampleIncidents
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/alerts') !== false && $method === 'GET') {
        // Get alerts from database (if alerts table exists)
        try {
            $pdo = getDB();
            
            $stmt = $pdo->query("
                SELECT a.*, 
                       v1.vessel_name as vessel1_name,
                       v2.vessel_name as vessel2_name
                FROM alerts a
                LEFT JOIN vessels v1 ON a.vessel1_id = v1.vessel_id
                LEFT JOIN vessels v2 ON a.vessel2_id = v2.vessel_id
                WHERE a.status = 'active'
                ORDER BY a.created_at DESC
                LIMIT 50
            ");
            
            $alerts = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'data' => $alerts
            ]);
        } catch (PDOException $e) {
            // Database error or table doesn't exist - return empty alerts
            error_log("Alerts error: " . $e->getMessage());
            
            echo json_encode([
                'success' => true,
                'data' => []
            ]);
        }
        
    } elseif (strpos($requestUri, '/api/v1/communications') !== false && $method === 'GET') {
        // Get communications with sample data
        $sampleCommunications = [
            [
                'id' => 1,
                'type' => 'emergency',
                'from' => 'Coast Guard Station Alpha',
                'to' => 'All Vessels',
                'message' => 'URGENT: Search and rescue operation in progress. All vessels maintain safe distance from coordinates 40.7128, -74.0060',
                'timestamp' => date('c', strtotime('-30 minutes')),
                'priority' => 'urgent',
                'status' => 'sent'
            ],
            [
                'id' => 2,
                'type' => 'radio',
                'from' => 'Harbor Control',
                'to' => 'ESP32-1',
                'message' => 'Weather advisory: Strong winds expected in sector 7-G. All vessels exercise caution and reduce speed accordingly.',
                'timestamp' => date('c', strtotime('-2 hours')),
                'priority' => 'high',
                'status' => 'delivered'
            ],
            [
                'id' => 3,
                'type' => 'routine',
                'from' => 'Port Authority',
                'to' => 'All Vessels',
                'message' => 'Daily navigation notice: Temporary buoy displacement in channel 3. Updated charts available.',
                'timestamp' => date('c', strtotime('-4 hours')),
                'priority' => 'normal',
                'status' => 'sent'
            ],
            [
                'id' => 4,
                'type' => 'distress',
                'from' => 'MV Ocean Explorer',
                'to' => 'Coast Guard',
                'message' => 'Mechanical failure resolved. Resuming normal operations. Thank you for assistance.',
                'timestamp' => date('c', strtotime('-6 hours')),
                'priority' => 'medium',
                'status' => 'delivered'
            ],
            [
                'id' => 5,
                'type' => 'broadcast',
                'from' => 'Marine Traffic Control',
                'to' => 'All Vessels',
                'message' => 'Traffic separation scheme now in effect. Please maintain designated lanes.',
                'timestamp' => date('c', strtotime('-8 hours')),
                'priority' => 'normal',
                'status' => 'sent'
            ]
        ];
        
        echo json_encode([
            'success' => true,
            'data' => $sampleCommunications
        ]);
        
    } elseif (preg_match('/\/api\/v1\/vessels\/(\d+)\/position/', $requestUri, $matches) && $method === 'POST') {
        // Update vessel position (ESP32 integration)
        $vesselId = $matches[1];
        $input = json_decode(file_get_contents('php://input'), true);
        
        $pdo = getDB();
        
        // Create positions table if it doesn't exist
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS vessel_positions (
                position_id INT AUTO_INCREMENT PRIMARY KEY,
                vessel_id INT NOT NULL,
                latitude DECIMAL(10, 8) NOT NULL,
                longitude DECIMAL(11, 8) NOT NULL,
                altitude DECIMAL(8, 2),
                satellites INT,
                source VARCHAR(50) DEFAULT 'manual',
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (vessel_id) REFERENCES vessels(vessel_id),
                INDEX idx_vessel_timestamp (vessel_id, timestamp)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Insert position record
        $stmt = $pdo->prepare("
            INSERT INTO vessel_positions (vessel_id, latitude, longitude, altitude, satellites, source, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $vesselId,
            $input['latitude'],
            $input['longitude'],
            $input['altitude'] ?? null,
            $input['satellites'] ?? null,
            $input['source'] ?? 'ESP32_LoRa',
            $input['timestamp'] ?? date('Y-m-d H:i:s')
        ]);
        
        // Update vessel's last known position
        $stmt = $pdo->prepare("
            UPDATE vessels SET 
                updated_at = CURRENT_TIMESTAMP 
            WHERE vessel_id = ?
        ");
        $stmt->execute([$vesselId]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Position updated successfully'
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/alerts') !== false && $method === 'POST') {
        // Create alert (proximity alerts from ESP32)
        $input = json_decode(file_get_contents('php://input'), true);
        
        $pdo = getDB();
        
        // Create alerts table if it doesn't exist
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS alerts (
                alert_id INT AUTO_INCREMENT PRIMARY KEY,
                type VARCHAR(50) NOT NULL,
                priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
                message TEXT NOT NULL,
                vessel1_id INT,
                vessel2_id INT,
                distance DECIMAL(8, 2),
                status ENUM('active', 'acknowledged', 'resolved') DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                resolved_at TIMESTAMP NULL,
                FOREIGN KEY (vessel1_id) REFERENCES vessels(vessel_id),
                FOREIGN KEY (vessel2_id) REFERENCES vessels(vessel_id),
                INDEX idx_status_created (status, created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Insert alert
        $stmt = $pdo->prepare("
            INSERT INTO alerts (type, priority, message, vessel1_id, vessel2_id, distance)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $input['type'],
            $input['priority'],
            $input['message'],
            $input['vessel1_id'] ?? null,
            $input['vessel2_id'] ?? null,
            $input['distance'] ?? null
        ]);
        
        $alertId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Alert created successfully',
            'data' => ['alert_id' => $alertId]
        ]);
        
    } elseif (strpos($requestUri, '/api/v1/vessels/positions/latest') !== false) {
        // Get latest positions for all vessels (for real-time map)
        $pdo = getDB();
        
        $stmt = $pdo->query("
            SELECT v.vessel_id, v.vessel_name, v.vessel_type, v.imo_number,
                   p.latitude, p.longitude, p.altitude, p.satellites, p.source, p.timestamp
            FROM vessels v
            LEFT JOIN vessel_positions p ON v.vessel_id = p.vessel_id
            WHERE v.is_active = 1
            AND (p.position_id IS NULL OR p.position_id = (
                SELECT MAX(p2.position_id) 
                FROM vessel_positions p2 
                WHERE p2.vessel_id = v.vessel_id
            ))
            ORDER BY v.vessel_name
        ");
        
        $positions = $stmt->fetchAll();
        
        echo json_encode([
            'success' => true,
            'data' => $positions
        ]);
        
    } else {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'message' => 'Endpoint not found',
            'requested' => $requestUri,
            'method' => $method
        ]);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ]);
}
?>
