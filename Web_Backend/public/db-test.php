<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Load environment variables
require_once __DIR__ . '/../vendor/autoload.php';

$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

$result = [
    'timestamp' => date('c'),
    'php_version' => PHP_VERSION,
    'environment' => []
];

// Check environment variables
$envVars = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASS'];
foreach ($envVars as $var) {
    $result['environment'][$var] = $_ENV[$var] ?? 'NOT SET';
}

// Test database connection
try {
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $_ENV['DB_HOST'] ?? 'localhost',
        $_ENV['DB_PORT'] ?? 3306,
        $_ENV['DB_NAME'] ?? 'mers_db'
    );
    
    $result['database']['dsn'] = $dsn;
    $result['database']['attempting_connection'] = true;
    
    $pdo = new PDO(
        $dsn,
        $_ENV['DB_USER'] ?? 'root',
        $_ENV['DB_PASS'] ?? '',
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
    
    $result['database']['status'] = 'connected';
    $result['database']['server_info'] = $pdo->getAttribute(PDO::ATTR_SERVER_INFO);
    
    // Test a simple query
    $stmt = $pdo->query('SELECT 1 as test');
    $testResult = $stmt->fetch();
    $result['database']['query_test'] = $testResult['test'] === 1 ? 'success' : 'failed';
    
    // Check if mers_db exists
    $stmt = $pdo->query("SHOW DATABASES LIKE 'mers_db'");
    $dbExists = $stmt->fetch();
    $result['database']['mers_db_exists'] = $dbExists ? true : false;
    
    if ($dbExists) {
        // Check tables
        $pdo->exec('USE mers_db');
        $stmt = $pdo->query('SHOW TABLES');
        $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
        $result['database']['tables'] = $tables;
    }
    
} catch (PDOException $e) {
    $result['database']['status'] = 'failed';
    $result['database']['error'] = $e->getMessage();
    $result['database']['code'] = $e->getCode();
}

// Test if Slim framework loads
try {
    $result['slim']['autoload'] = class_exists('Slim\\App') ? 'success' : 'failed';
} catch (Exception $e) {
    $result['slim']['autoload'] = 'failed';
    $result['slim']['error'] = $e->getMessage();
}

$result['status'] = 'diagnostic_complete';

echo json_encode($result, JSON_PRETTY_PRINT);
?>
