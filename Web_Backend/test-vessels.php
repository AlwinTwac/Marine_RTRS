<?php
header('Content-Type: application/json');

// Load environment
require_once __DIR__ . '/vendor/autoload.php';
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__);
$dotenv->load();

echo "=== Testing Vessels Endpoint ===\n\n";

// Test 1: Environment Variables
echo "1. Environment Variables:\n";
echo "   DB_HOST: " . ($_ENV['DB_HOST'] ?? 'NOT SET') . "\n";
echo "   DB_PORT: " . ($_ENV['DB_PORT'] ?? 'NOT SET') . "\n";
echo "   DB_NAME: " . ($_ENV['DB_NAME'] ?? 'NOT SET') . "\n";
echo "   DB_USER: " . ($_ENV['DB_USER'] ?? 'NOT SET') . "\n\n";

// Test 2: Database Connection
echo "2. Database Connection Test:\n";
try {
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $_ENV['DB_HOST'] ?? 'localhost',
        $_ENV['DB_PORT'] ?? 3306,
        $_ENV['DB_NAME'] ?? 'mers_db'
    );
    
    echo "   DSN: {$dsn}\n";
    
    $pdo = new PDO($dsn, $_ENV['DB_USER'] ?? 'root', $_ENV['DB_PASS'] ?? '', [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    
    echo "   ✓ Database connected successfully\n\n";
    
    // Test 3: Check if vessels table exists
    echo "3. Vessels Table Check:\n";
    try {
        $stmt = $pdo->query("DESCRIBE vessels");
        $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
        echo "   ✓ Vessels table exists\n";
        echo "   Columns: " . implode(', ', $columns) . "\n\n";
        
        // Test 4: Count vessels
        echo "4. Vessel Count:\n";
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM vessels");
        $count = $stmt->fetch()['total'];
        echo "   Total vessels: {$count}\n\n";
        
        // Test 5: Fetch vessels data
        echo "5. Fetching Vessels Data:\n";
        $stmt = $pdo->query("SELECT * FROM vessels ORDER BY vessel_name");
        $vessels = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "   Fetched: " . count($vessels) . " vessels\n";
        
        if (count($vessels) > 0) {
            echo "   Sample vessel:\n";
            echo "   " . json_encode($vessels[0], JSON_PRETTY_PRINT) . "\n\n";
            
            // Test 6: API Response Format
            echo "6. API Response Format:\n";
            $response = [
                'success' => true,
                'data' => $vessels
            ];
            echo "   " . json_encode($response, JSON_PRETTY_PRINT) . "\n";
        } else {
            echo "   ⚠ No vessels found in database\n";
        }
        
    } catch (PDOException $e) {
        echo "   ✗ Error with vessels table: " . $e->getMessage() . "\n";
    }
    
} catch (PDOException $e) {
    echo "   ✗ Database connection failed: " . $e->getMessage() . "\n";
    echo "   Code: " . $e->getCode() . "\n";
}
