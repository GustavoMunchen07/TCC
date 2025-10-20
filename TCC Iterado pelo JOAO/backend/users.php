<?php
header("Content-Type: application/json");
require_once "config.php";

$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {
    case "GET":
        handleGet($conn);
        break;
    case "POST":
        handlePost($conn);
        break;
    case "PUT":
        handlePut($conn);
        break;
    case "DELETE":
        handleDelete($conn);
        break;
    default:
        http_response_code(405);
        echo json_encode(["message" => "Method not allowed"]);
        break;
}

function handleGet($conn) {
    $id = $_GET["id"] ?? null;
    if ($id) {
        $stmt = $conn->prepare("SELECT id, name, email, role FROM users WHERE id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $user = $result->fetch_assoc();
        if ($user) {
            echo json_encode($user);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "User not found"]);
        }
    } else {
        $result = $conn->query("SELECT id, name, email, role FROM users");
        $users = [];
        while ($row = $result->fetch_assoc()) {
            $users[] = $row;
        }
        echo json_encode($users);
    }
}

function handlePost($conn) {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = "user_" . uniqid();
    $name = $data["name"] ?? null;
    $email = $data["email"] ?? null;
    $password = password_hash($data["password"] ?? "", PASSWORD_DEFAULT);
    $role = $data["role"] ?? "customer";

    if (!$name || !$email || !$data["password"]) {
        http_response_code(400);
        echo json_encode(["message" => "Missing required fields"]);
        return;
    }

    $stmt = $conn->prepare("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("sssss", $id, $name, $email, $password, $role);

    if ($stmt->execute()) {
        http_response_code(201);
        echo json_encode(["message" => "User created", "id" => $id]);
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error creating user: " . $conn->error]);
    }
}

function handlePut($conn) {
    $id = $_GET["id"] ?? null;
    $data = json_decode(file_get_contents("php://input"), true);
    $name = $data["name"] ?? null;
    $email = $data["email"] ?? null;
    $password = isset($data["password"]) ? password_hash($data["password"], PASSWORD_DEFAULT) : null;
    $role = $data["role"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "User ID is required"]);
        return;
    }

    $fields = [];
    $params = [];
    $types = "";

    if ($name) { $fields[] = "name = ?"; $params[] = $name; $types .= "s"; }
    if ($email) { $fields[] = "email = ?"; $params[] = $email; $types .= "s"; }
    if ($password) { $fields[] = "password = ?"; $params[] = $password; $types .= "s"; }
    if ($role) { $fields[] = "role = ?"; $params[] = $role; $types .= "s"; }

    if (empty($fields)) {
        http_response_code(400);
        echo json_encode(["message" => "No fields to update"]);
        return;
    }

    $query = "UPDATE users SET " . implode(", ", $fields) . " WHERE id = ?";
    $params[] = $id;
    $types .= "s";

    $stmt = $conn->prepare($query);
    $stmt->bind_param($types, ...$params);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(["message" => "User updated"]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "User not found or no changes made"]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error updating user: " . $conn->error]);
    }
}

function handleDelete($conn) {
    $id = $_GET["id"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "User ID is required"]);
        return;
    }

    $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
    $stmt->bind_param("s", $id);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(["message" => "User deleted"]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "User not found"]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting user: " . $conn->error]);
    }
}

$conn->close();
?>
