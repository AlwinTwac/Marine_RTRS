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
    
    $result = [
        'success' => true,
        'timestamp' => date('c'),
        'tables' => []
    ];
    
    // Check gps_logs table structure
    try {
        $stmt = $pdo->query("DESCRIBE gps_logs");
        $columns = $stmt->fetchAll();
        $result['tables']['gps_logs'] = [
            'exists' => true,
            'columns' => $columns,
            'sample_data' => null
        ];
        
        // Get sample data if table has records
        try {
            $stmt = $pdo->query("SELECT * FROM gps_logs LIMIT 1");
            $sample = $stmt->fetch();
            if ($sample) {
                $result['tables']['gps_logs']['sample_data'] = $sample;
            }
        } catch (Exception $e) {
            $result['tables']['gps_logs']['sample_error'] = $e->getMessage();
        }
        
    } catch (Exception $e) {
        $result['tables']['gps_logs'] = [
            'exists' => false,
            'error' => $e->getMessage()
        ];
    }
    
    // Check gps_logs2 table structure
    try {
        $stmt = $pdo->query("DESCRIBE gps_logs2");
        $columns = $stmt->fetchAll();
        $result['tables']['gps_logs2'] = [
            'exists' => true,
            'columns' => $columns,
            'sample_data' => null
        ];
        
        // Get sample data
        try {
            $stmt = $pdo->query("SELECT * FROM gps_logs2 LIMIT 1");
            $sample = $stmt->fetch();
            if ($sample) {
                $result['tables']['gps_logs2']['sample_data'] = $sample;
            }
        } catch (Exception $e) {
            $result['tables']['gps_logs2']['sample_error'] = $e->getMessage();
        }
        
    } catch (Exception $e) {
        $result['tables']['gps_logs2'] = [
            'exists' => false,
            'error' => $e->getMessage()
        ];
    }
    
    echo json_encode($result, JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'timestamp' => date('c')
    ], JSON_PRETTY_PRINT);
}
?>
