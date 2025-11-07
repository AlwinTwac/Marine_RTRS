<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    // Load environment and dependencies
    require_once __DIR__ . '/../vendor/autoload.php';
    
    $dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
    $dotenv->load();
    
    // Test if we can create a basic Slim app
    $app = \Slim\Factory\AppFactory::create();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Slim framework is working',
        'timestamp' => date('c'),
        'test_route' => 'http://localhost:8080/api/v1/health'
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => 'Slim framework error',
        'error' => $e->getMessage(),
        'timestamp' => date('c')
    ]);
}
?>
