<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$payload = json_decode(file_get_contents('php://input'), true) ?? [];
$order = $payload['order'] ?? [];

if (!is_array($order) || count($order) === 0) {
    json_response(['error' => 'Invalid order payload'], 422);
}

$userId = require_login();
$mysqli = db();
$stmt = $mysqli->prepare('UPDATE tasks SET position_index = ? WHERE id = ? AND user_id = ?');

foreach (array_values($order) as $index => $id) {
    $position = $index + 1;
    $taskId = (string)$id;
    $stmt->bind_param('isi', $position, $taskId, $userId);
    $stmt->execute();
}

json_response(['success' => true]);
