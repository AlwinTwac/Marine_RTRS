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
    
    // Test vessels table
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM vessels");
    $vesselCount = $stmt->fetch();
    
    // Get sample vessels
    $stmt = $pdo->query("SELECT * FROM vessels LIMIT 5");
    $sampleVessels = $stmt->fetchAll();
    
    echo json_encode([
        'success' => true,
        'message' => 'Database connection successful',
        'config' => [
            'host' => $_ENV['DB_HOST'] ?? 'localhost',
            'port' => $_ENV['DB_PORT'] ?? 3306,
            'database' => $_ENV['DB_NAME'] ?? 'mers_db',
            'user' => $_ENV['DB_USER'] ?? 'root'
        ],
        'vessel_count' => $vesselCount['count'],
        'sample_vessels' => $sampleVessels
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed: ' . $e->getMessage(),
        'config' => [
            'host' => $_ENV['DB_HOST'] ?? 'localhost',
            'port' => $_ENV['DB_PORT'] ?? 3306,
            'database' => $_ENV['DB_NAME'] ?? 'mers_db',
            'user' => $_ENV['DB_USER'] ?? 'root'
        ]
    ]);
}
?>
