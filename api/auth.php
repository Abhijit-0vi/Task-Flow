<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$action = $_GET['action'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'me') {
    $userId = current_user_id();
    if ($userId === null) {
        json_response(['authenticated' => false]);
    }

    $mysqli = db();
    $stmt = $mysqli->prepare('SELECT id, name, email FROM users WHERE id = ?');
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    if (!$user) {
        // Session points at a user that no longer exists.
        session_destroy();
        json_response(['authenticated' => false]);
    }
    json_response(['authenticated' => true, 'user' => $user]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($action === 'register') {
    $name = trim((string)($input['name'] ?? ''));
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if ($name === '' || $email === '' || $password === '') {
        json_response(['error' => 'Name, email, and password are required'], 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(['error' => 'Invalid email address'], 422);
    }
    if (strlen($password) < 8) {
        json_response(['error' => 'Password must be at least 8 characters'], 422);
    }

    $mysqli = db();

    $stmt = $mysqli->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    if ($stmt->get_result()->fetch_assoc()) {
        json_response(['error' => 'An account with that email already exists'], 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $mysqli->prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
    $stmt->bind_param('sss', $name, $email, $hash);
    if (!$stmt->execute()) {
        json_response(['error' => 'Failed to create account'], 500);
    }

    $userId = $mysqli->insert_id;
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;

    json_response(['user' => ['id' => $userId, 'name' => $name, 'email' => $email]], 201);
}

if ($action === 'login') {
    $email = strtolower(trim((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    if ($email === '' || $password === '') {
        json_response(['error' => 'Email and password are required'], 422);
    }

    $mysqli = db();
    $stmt = $mysqli->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        json_response(['error' => 'Invalid email or password'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$user['id'];

    json_response(['user' => ['id' => $user['id'], 'name' => $user['name'], 'email' => $user['email']]]);
}

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    json_response(['success' => true]);
}

json_response(['error' => 'Unknown action'], 400);
