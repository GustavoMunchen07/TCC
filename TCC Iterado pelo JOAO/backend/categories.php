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
        $stmt = $conn->prepare("SELECT id, name FROM categories WHERE id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $category = $result->fetch_assoc();
        if ($category) {
            echo json_encode($category);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Category not found"]);
        }
    } else {
        $result = $conn->query("SELECT id, name FROM categories");
        $categories = [];
        while ($row = $result->fetch_assoc()) {
            $categories[] = $row;
        }
        echo json_encode($categories);
    }
}

function handlePost($conn) {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = $data["id"] ?? "cat_" . uniqid();
    $name = $data["name"] ?? null;

    if (!$name) {
        http_response_code(400);
        echo json_encode(["message" => "Category name is required"]);
        return;
    }

    $stmt = $conn->prepare("INSERT INTO categories (id, name) VALUES (?, ?)");
    $stmt->bind_param("ss", $id, $name);

    if ($stmt->execute()) {
        http_response_code(201);
        echo json_encode(["message" => "Category created", "id" => $id]);
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error creating category: " . $conn->error]);
    }
}

function handlePut($conn) {
    $id = $_GET["id"] ?? null;
    $data = json_decode(file_get_contents("php://input"), true);
    $name = $data["name"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "Category ID is required"]);
        return;
    }

    if (!$name) {
        http_response_code(400);
        echo json_encode(["message" => "Category name is required"]);
        return;
    }

    $stmt = $conn->prepare("UPDATE categories SET name = ? WHERE id = ?");
    $stmt->bind_param("ss", $name, $id);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(["message" => "Category updated"]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Category not found or no changes made"]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error updating category: " . $conn->error]);
    }
}

function handleDelete($conn) {
    $id = $_GET["id"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "Category ID is required"]);
        return;
    }

    $stmt = $conn->prepare("DELETE FROM categories WHERE id = ?");
    $stmt->bind_param("s", $id);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(["message" => "Category deleted"]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Category not found"]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting category: " . $conn->error]);
    }
}

$conn->close();
?>
