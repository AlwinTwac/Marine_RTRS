<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

// Load environment variables
require_once __DIR__ . '/../vendor/autoload.php';

$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

$result = [
    'timestamp' => date('c'),
    'steps' => []
];

try {
    // Connect without specifying database first
    $dsn = sprintf(
        'mysql:host=%s;port=%d;charset=utf8mb4',
        $_ENV['DB_HOST'] ?? 'localhost',
        $_ENV['DB_PORT'] ?? 3306
    );
    
    $pdo = new PDO(
        $dsn,
        $_ENV['DB_USER'] ?? 'root',
        $_ENV['DB_PASS'] ?? '',
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
    
    $result['steps'][] = '✅ Connected to MySQL server';
    
    // Create database
    $dbName = $_ENV['DB_NAME'] ?? 'mers_db';
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $result['steps'][] = "✅ Database '{$dbName}' created/verified";
    
    // Use the database
    $pdo->exec("USE `{$dbName}`");
    $result['steps'][] = "✅ Using database '{$dbName}'";
    
    // Create vessels table
    $createVesselsTable = "
    CREATE TABLE IF NOT EXISTS vessels (
        vessel_id INT AUTO_INCREMENT PRIMARY KEY,
        imo_number VARCHAR(7) UNIQUE NOT NULL,
        vessel_name VARCHAR(255) NOT NULL,
        call_sign VARCHAR(10),
        mmsi VARCHAR(9),
        vessel_type ENUM('cargo', 'tanker', 'passenger', 'fishing', 'pleasure', 'tug', 'pilot', 'search_rescue', 'military', 'research', 'other') NOT NULL,
        flag_state VARCHAR(100),
        gross_tonnage INT,
        length DECIMAL(8,2),
        beam DECIMAL(8,2),
        draft DECIMAL(8,2),
        owner_company VARCHAR(255),
        captain_name VARCHAR(255),
        emergency_contact VARCHAR(50),
        email VARCHAR(255),
        port_of_registry VARCHAR(255),
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_vessel_type (vessel_type),
        INDEX idx_is_active (is_active),
        INDEX idx_imo_number (imo_number)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    
    $pdo->exec($createVesselsTable);
    $result['steps'][] = '✅ Vessels table created/verified';
    
    // Create users table for authentication
    $createUsersTable = "
    CREATE TABLE IF NOT EXISTS users (
        user_id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        role ENUM('admin', 'operator', 'captain', 'coast_guard', 'port_authority') DEFAULT 'operator',
        is_active BOOLEAN DEFAULT TRUE,
        last_login TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (username),
        INDEX idx_email (email),
        INDEX idx_role (role)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    
    $pdo->exec($createUsersTable);
    $result['steps'][] = '✅ Users table created/verified';
    
    // Create admin user if not exists
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE username = 'admin'");
    $stmt->execute();
    $adminExists = $stmt->fetchColumn() > 0;
    
    if (!$adminExists) {
        $passwordHash = password_hash('password', PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("
            INSERT INTO users (username, email, password_hash, first_name, last_name, role) 
            VALUES ('admin', 'admin@mers.local', ?, 'System', 'Administrator', 'admin')
        ");
        $stmt->execute([$passwordHash]);
        $result['steps'][] = '✅ Admin user created (username: admin, password: password)';
    } else {
        $result['steps'][] = '✅ Admin user already exists';
    }
    
    // Test database connection with the new database
    $stmt = $pdo->query('SELECT COUNT(*) as vessel_count FROM vessels');
    $vesselCount = $stmt->fetch()['vessel_count'];
    $result['steps'][] = "✅ Database test successful - {$vesselCount} vessels found";
    
    $result['status'] = 'success';
    $result['message'] = 'Database setup completed successfully!';
    
} catch (Exception $e) {
    $result['status'] = 'error';
    $result['error'] = $e->getMessage();
    $result['steps'][] = "❌ Error: " . $e->getMessage();
}

echo json_encode($result, JSON_PRETTY_PRINT);
?>
