<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Load environment
require_once __DIR__ . '/../vendor/autoload.php';
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

try {
    // Test database connection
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
    
    $result = [
        'success' => true,
        'message' => 'GPS data test',
        'data' => []
    ];
    
    // Test gps_logs table
    try {
        $stmt = $pdo->query("SELECT * FROM gps_logs ORDER BY timestamp DESC LIMIT 5");
        $gpsLogs1 = $stmt->fetchAll();
        
        // Also get column info
        $columnsStmt = $pdo->query("DESCRIBE gps_logs");
        $columns1 = $columnsStmt->fetchAll();
        
        $result['data']['gps_logs'] = [
            'count' => count($gpsLogs1),
            'latest' => $gpsLogs1[0] ?? null,
            'sample' => $gpsLogs1,
            'columns' => $columns1,
            'raw_latest' => $gpsLogs1[0] ?? null // Show raw data exactly as stored
        ];
    } catch (Exception $e) {
        $result['data']['gps_logs'] = [
            'error' => $e->getMessage()
        ];
    }
    
    // Test gps_logs2 table
    try {
        $stmt = $pdo->query("SELECT * FROM gps_logs2 ORDER BY timestamp DESC LIMIT 5");
        $gpsLogs2 = $stmt->fetchAll();
        
        // Also get column info
        $columnsStmt = $pdo->query("DESCRIBE gps_logs2");
        $columns2 = $columnsStmt->fetchAll();
        
        $result['data']['gps_logs2'] = [
            'count' => count($gpsLogs2),
            'latest' => $gpsLogs2[0] ?? null,
            'sample' => $gpsLogs2,
            'columns' => $columns2,
            'raw_latest' => $gpsLogs2[0] ?? null // Show raw data exactly as stored
        ];
    } catch (Exception $e) {
        $result['data']['gps_logs2'] = [
            'error' => $e->getMessage()
        ];
    }
    
    echo json_encode($result, JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed: ' . $e->getMessage()
    ], JSON_PRETTY_PRINT);
}
?>
