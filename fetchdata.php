<?php
header('Content-Type: application/json');

// ----------------------
// Database credentials
// ----------------------
$host = "localhost";
$user = "root";
$pass = "pass";  // change if needed
$dbname = "mers_db";
$port = "1429";

// ----------------------
// Connect to database
// ----------------------
$conn = new mysqli($host, $user, $pass, $dbname,$port);
if ($conn->connect_error) {
    die(json_encode(["status" => "error", "message" => "Database connection failed"]));
}

// ----------------------
// Validate POST data
// ----------------------
if (isset($_POST['latitude'], $_POST['longitude'], $_POST['satellites'], $_POST['altitude'], $_POST['table'])) {

    $latitude   = $conn->real_escape_string($_POST['latitude']);
    $longitude  = $conn->real_escape_string($_POST['longitude']);
    $satellites = intval($_POST['satellites']);
    $altitude   = floatval($_POST['altitude']);
    $table      = $conn->real_escape_string($_POST['table']);

    // Whitelist tables
    if (!in_array($table, ['gps_logs', 'gps_logs2'])) {
        echo json_encode(["status" => "error", "message" => "Invalid table name"]);
        exit;
    }

    // Insert GPS data
    $sql = "INSERT INTO $table (latitude, longitude, satellites, altitude, timestamp)
            VALUES ('$latitude', '$longitude', '$satellites', '$altitude', NOW())";

    $result = [];
    if ($conn->query($sql) === TRUE) {
        $result["status"] = "success";
        $result["table"] = $table;
        $result["message"] = "Data inserted successfully";

        // Check for alert (distance parameter sent optionally)
        if (isset($_POST['alert']) && $_POST['alert'] === "1") {
            $alertMsg = "WARNING VESSEL WITHIN COLLISION RANGE!";
            $notifSql = "INSERT INTO notifications (message, latitude, longitude, timestamp)
                         VALUES ('$alertMsg', '$latitude', '$longitude', NOW())";
            if ($conn->query($notifSql) === TRUE) {
                $result["notification"] = "Alert inserted into notifications table";
            } else {
                $result["notification"] = "Failed to insert alert: " . $conn->error;
            }
        }

    } else {
        $result["status"] = "error";
        $result["message"] = $conn->error;
    }

    echo json_encode($result);

} else {
    echo json_encode(["status" => "error", "message" => "Missing parameters"]);
}

$conn->close();
?>