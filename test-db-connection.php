<?php
/**
 * Database Connection Test for Laragon
 * This script tests different connection parameters to find the correct ones
 */

echo "<h1>MERS Database Connection Test</h1>\n";
echo "<pre>\n";

// Test configurations
$testConfigs = [
    ['host' => 'localhost', 'port' => 1429, 'user' => 'root', 'pass' => ''],
    ['host' => '127.0.0.1', 'port' => 1429, 'user' => 'root', 'pass' => ''],
    ['host' => 'localhost', 'port' => 1429, 'user' => 'root', 'pass' => 'root'],
    ['host' => '127.0.0.1', 'port' => 1429, 'user' => 'root', 'pass' => 'root'],
    ['host' => 'localhost', 'port' => 1429, 'user' => 'root', 'pass' => 'password'],
    ['host' => '127.0.0.1', 'port' => 1429, 'user' => 'root', 'pass' => 'password'],
    ['host' => 'localhost', 'port' => 3306, 'user' => 'root', 'pass' => ''],
    ['host' => '127.0.0.1', 'port' => 3306, 'user' => 'root', 'pass' => ''],
];

foreach ($testConfigs as $i => $config) {
    echo "Test " . ($i + 1) . ": ";
    echo "Host: {$config['host']}, Port: {$config['port']}, User: {$config['user']}, Pass: '" . ($config['pass'] ?: 'empty') . "'\n";
    
    try {
        $dsn = "mysql:host={$config['host']};port={$config['port']};charset=utf8mb4";
        $pdo = new PDO($dsn, $config['user'], $config['pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        
        echo "✅ SUCCESS! Connection established.\n";
        
        // Test database creation
        try {
            $pdo->exec("CREATE DATABASE IF NOT EXISTS mers_db");
            echo "✅ Database 'mers_db' created/verified.\n";
            
            // Test selecting the database
            $pdo->exec("USE mers_db");
            echo "✅ Database 'mers_db' selected successfully.\n";
            
            echo "🎉 WORKING CONFIGURATION FOUND!\n";
            echo "Update your .env file with these settings:\n";
            echo "DB_HOST={$config['host']}\n";
            echo "DB_PORT={$config['port']}\n";
            echo "DB_USER={$config['user']}\n";
            echo "DB_PASS={$config['pass']}\n";
            echo "\n";
            break;
            
        } catch (Exception $e) {
            echo "⚠️  Connected but database operations failed: " . $e->getMessage() . "\n";
        }
        
    } catch (Exception $e) {
        echo "❌ FAILED: " . $e->getMessage() . "\n";
    }
    
    echo "\n";
}

echo "Test completed.\n";
echo "</pre>";
?>
