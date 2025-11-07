<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

try {
    $pdo = getDB();
    
    // Get parameters
    $message = $_GET['message'] ?? 'Test notification from system';
    $latitude = $_GET['lat'] ?? -17.8537;
    $longitude = $_GET['lng'] ?? 31.0066;
    
    // Insert test notification
    $sql = "INSERT INTO notifications (message, latitude, longitude, timestamp) VALUES (?, ?, ?, NOW())";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$message, $latitude, $longitude]);
    
    $notificationId = $pdo->lastInsertId();
    
    echo json_encode([
        'success' => true,
        'message' => 'Test notification added successfully',
        'data' => [
            'id' => $notificationId,
            'message' => $message,
            'latitude' => (float)$latitude,
            'longitude' => (float)$longitude,
            'timestamp' => date('Y-m-d H:i:s')
        ]
    ]);
    
} catch (PDOException $e) {
    error_log("Add notification error: " . $e->getMessage());
    
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
