<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Load environment
require_once __DIR__ . '/../vendor/autoload.php';
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

try {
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
    
    echo json_encode([
        'success' => true,
        'timestamp' => date('c'),
        'debug_info' => [
            'database' => $_ENV['DB_NAME'] ?? 'mers_db',
            'host' => $_ENV['DB_HOST'] ?? 'localhost',
            'port' => $_ENV['DB_PORT'] ?? 3306
        ],
        'gps_data' => [
            'gps_logs' => [
                'latest' => $pdo->query("SELECT * FROM gps_logs ORDER BY timestamp DESC LIMIT 1")->fetch() ?: null,
                'count' => $pdo->query("SELECT COUNT(*) as count FROM gps_logs")->fetch()['count']
            ],
            'gps_logs2' => [
                'latest' => $pdo->query("SELECT * FROM gps_logs2 ORDER BY timestamp DESC LIMIT 1")->fetch() ?: null,
                'count' => $pdo->query("SELECT COUNT(*) as count FROM gps_logs2")->fetch()['count']
            ]
        ]
    ], JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'timestamp' => date('c')
    ], JSON_PRETTY_PRINT);
}
?>
