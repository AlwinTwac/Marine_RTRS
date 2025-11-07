<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Load environment variables
require_once __DIR__ . '/../vendor/autoload.php';
$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

// Get Twilio credentials from environment
$twilioSid = $_ENV['TWILIO_SID'] ?? '';
$twilioToken = $_ENV['TWILIO_TOKEN'] ?? '';
$twilioFrom = $_ENV['TWILIO_FROM'] ?? '';
$twilioTo = $_ENV['TWILIO_ALERT_TO'] ?? '';

// Check if Twilio is configured
if (empty($twilioSid) || empty($twilioToken) || empty($twilioFrom) || empty($twilioTo)) {
    echo json_encode([
        'success' => false,
        'message' => 'Twilio SMS is not configured. Please check environment variables.',
        'configured' => [
            'sid' => !empty($twilioSid),
            'token' => !empty($twilioToken),
            'from' => !empty($twilioFrom),
            'to' => !empty($twilioTo)
        ]
    ]);
    exit;
}

// Get request data
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid JSON input'
    ]);
    exit;
}

// Extract message details
$message = $input['message'] ?? '';
$latitude = $input['latitude'] ?? null;
$longitude = $input['longitude'] ?? null;
$timestamp = $input['timestamp'] ?? date('Y-m-d H:i:s');
$priority = $input['priority'] ?? 'normal';

if (empty($message)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Message is required'
    ]);
    exit;
}

// Build SMS message
$smsBody = "🚨 MERS ALERT\n\n";
$smsBody .= "Priority: " . strtoupper($priority) . "\n\n";
$smsBody .= $message . "\n\n";

if ($latitude && $longitude) {
    $smsBody .= "Location: " . number_format($latitude, 6) . ", " . number_format($longitude, 6) . "\n";
}

$smsBody .= "Time: " . date('Y-m-d H:i:s', strtotime($timestamp));

try {
    // Twilio API endpoint
    $url = "https://api.twilio.com/2010-04-01/Accounts/{$twilioSid}/Messages.json";
    
    // Prepare POST data
    $data = [
        'To' => $twilioTo,
        'From' => $twilioFrom,
        'Body' => $smsBody
    ];
    
    // Initialize cURL
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($data));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_USERPWD, "{$twilioSid}:{$twilioToken}");
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/x-www-form-urlencoded'
    ]);
    
    // Execute request
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);
    
    if ($curlError) {
        throw new Exception("cURL error: " . $curlError);
    }
    
    $result = json_decode($response, true);
    
    if ($httpCode >= 200 && $httpCode < 300 && isset($result['sid'])) {
        // Success
        error_log("SMS sent successfully. SID: " . $result['sid'] . ", Status: " . $result['status']);
        
        echo json_encode([
            'success' => true,
            'message' => 'SMS sent successfully',
            'data' => [
                'sid' => $result['sid'],
                'status' => $result['status'],
                'to' => $twilioTo,
                'from' => $twilioFrom,
                'timestamp' => date('c'),
                'price' => $result['price'] ?? null,
                'price_unit' => $result['price_unit'] ?? null
            ]
        ]);
    } else {
        // Twilio API error
        $errorMessage = $result['message'] ?? 'Unknown error';
        $errorCode = $result['code'] ?? $httpCode;
        
        throw new Exception("Twilio API error ({$errorCode}): {$errorMessage}");
    }
    
} catch (Exception $e) {
    error_log("SMS sending failed: " . $e->getMessage());
    
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to send SMS: ' . $e->getMessage(),
        'error' => $e->getMessage()
    ]);
}
