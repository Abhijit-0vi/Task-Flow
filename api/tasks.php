<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$userId = require_login();
$mysqli = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $mysqli->prepare('SELECT id, title, description, due_date AS dueDate, priority, status, created_at AS createdAt, position_index AS `order` FROM tasks WHERE user_id = ? ORDER BY position_index ASC, created_at DESC');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $tasks = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    json_response($tasks);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $id = $input['id'] ?? bin2hex(random_bytes(16));
    $title = trim((string)($input['title'] ?? ''));
    if ($title === '') {
        json_response(['error' => 'Title is required'], 422);
    }

    $description = trim((string)($input['description'] ?? ''));
    $dueDate = !empty($input['dueDate']) ? (string)$input['dueDate'] : null;
    $priority = in_array(($input['priority'] ?? 'medium'), ['low', 'medium', 'high'], true) ? $input['priority'] : 'medium';
    $status = in_array(($input['status'] ?? 'pending'), ['pending', 'completed'], true) ? $input['status'] : 'pending';

    $nextOrderRes = $mysqli->prepare('SELECT COALESCE(MAX(position_index), 0) + 1 AS next_order FROM tasks WHERE user_id = ?');
    $nextOrderRes->bind_param('i', $userId);
    $nextOrderRes->execute();
    $nextOrderRow = $nextOrderRes->get_result()->fetch_assoc();
    $order = (int)($nextOrderRow['next_order'] ?? 1);

    $stmt = $mysqli->prepare('INSERT INTO tasks (id, user_id, title, description, due_date, priority, status, position_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->bind_param('sisssssi', $id, $userId, $title, $description, $dueDate, $priority, $status, $order);
    if (!$stmt->execute()) {
        json_response(['error' => 'Failed to create task'], 500);
    }

    $stmt = $mysqli->prepare('SELECT id, title, description, due_date AS dueDate, priority, status, created_at AS createdAt, position_index AS `order` FROM tasks WHERE id = ? AND user_id = ?');
    $stmt->bind_param('si', $id, $userId);
    $stmt->execute();
    $created = $stmt->get_result()->fetch_assoc();
    json_response($created, 201);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if (($_GET['completed'] ?? '') === '1') {
        $stmt = $mysqli->prepare("DELETE FROM tasks WHERE status = 'completed' AND user_id = ?");
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        json_response(['success' => true]);
    }

    json_response(['error' => 'Missing task id'], 400);
}

json_response(['error' => 'Method not allowed'], 405);
