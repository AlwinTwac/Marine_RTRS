<?php
echo "=== Testing API Endpoint ===\n\n";

// Test the actual URL that the frontend is calling
$apiUrl = 'http://localhost/Marine_RTTS/Web_Backend/public/api-test.php/api/v1/vessels';

echo "Testing URL: {$apiUrl}\n\n";

// Initialize cURL
$ch = curl_init($apiUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Accept: application/json',
    'Content-Type: application/json'
]);

// Execute request
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

echo "HTTP Status Code: {$httpCode}\n";

if ($error) {
    echo "cURL Error: {$error}\n";
} else {
    echo "Response:\n";
    
    // Try to decode JSON
    $data = json_decode($response, true);
    
    if ($data !== null) {
        echo json_encode($data, JSON_PRETTY_PRINT) . "\n";
        
        if (isset($data['success']) && $data['success']) {
            echo "\n✓ API endpoint is working correctly!\n";
            echo "   Vessels count: " . (isset($data['data']) ? count($data['data']) : 0) . "\n";
        } else {
            echo "\n✗ API returned success=false\n";
            if (isset($data['message'])) {
                echo "   Message: {$data['message']}\n";
            }
        }
    } else {
        echo "Raw Response:\n";
        echo $response . "\n";
        echo "\n✗ Response is not valid JSON\n";
    }
}
