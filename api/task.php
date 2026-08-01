<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$id = trim((string)($_GET['id'] ?? ''));
if ($id === '') {
    json_response(['error' => 'Missing task id'], 400);
}

$userId = require_login();
$mysqli = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $mysqli->prepare('SELECT id, title, description, due_date AS dueDate, priority, status, created_at AS createdAt, position_index AS `order` FROM tasks WHERE id = ? AND user_id = ?');
    $stmt->bind_param('si', $id, $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $task = $result ? $result->fetch_assoc() : null;
    if (!$task) {
        json_response(['error' => 'Task not found'], 404);
    }
    json_response($task);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $title = trim((string)($input['title'] ?? ''));
    if ($title === '') {
        json_response(['error' => 'Title is required'], 422);
    }

    $description = trim((string)($input['description'] ?? ''));
    $dueDate = !empty($input['dueDate']) ? (string)$input['dueDate'] : null;
    $priority = in_array(($input['priority'] ?? 'medium'), ['low', 'medium', 'high'], true) ? $input['priority'] : 'medium';
    $status = in_array(($input['status'] ?? 'pending'), ['pending', 'completed'], true) ? $input['status'] : 'pending';
    $order = isset($input['order']) ? (int)$input['order'] : 0;

    $ownsStmt = $mysqli->prepare('SELECT id FROM tasks WHERE id = ? AND user_id = ?');
    $ownsStmt->bind_param('si', $id, $userId);
    $ownsStmt->execute();
    if (!$ownsStmt->get_result()->fetch_assoc()) {
        json_response(['error' => 'Task not found'], 404);
    }

    $stmt = $mysqli->prepare('UPDATE tasks SET title = ?, description = ?, due_date = ?, priority = ?, status = ?, position_index = ? WHERE id = ? AND user_id = ?');
    $stmt->bind_param('sssssisi', $title, $description, $dueDate, $priority, $status, $order, $id, $userId);
    if (!$stmt->execute()) {
        json_response(['error' => 'Failed to update task'], 500);
    }

    $stmt = $mysqli->prepare('SELECT id, title, description, due_date AS dueDate, priority, status, created_at AS createdAt, position_index AS `order` FROM tasks WHERE id = ? AND user_id = ?');
    $stmt->bind_param('si', $id, $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $task = $result ? $result->fetch_assoc() : null;
    json_response($task);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $stmt = $mysqli->prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?');
    $stmt->bind_param('si', $id, $userId);
    if (!$stmt->execute()) {
        json_response(['error' => 'Failed to delete task'], 500);
    }
    json_response(['success' => true]);
}

json_response(['error' => 'Method not allowed'], 405);
