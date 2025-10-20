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
        $stmt = $conn->prepare("SELECT * FROM orders WHERE id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $order = $result->fetch_assoc();

        if ($order) {
            $order["items"] = [];
            $stmt_items = $conn->prepare("SELECT * FROM order_items WHERE order_id = ?");
            $stmt_items->bind_param("s", $id);
            $stmt_items->execute();
            $res_items = $stmt_items->get_result();
            while ($row_item = $res_items->fetch_assoc()) {
                $item_id = $row_item["id"];
                $row_item["customizations"] = [];
                $stmt_cust = $conn->prepare("SELECT label, value FROM order_item_customizations WHERE order_item_id = ?");
                $stmt_cust->bind_param("i", $item_id);
                $stmt_cust->execute();
                $res_cust = $stmt_cust->get_result();
                while ($row_cust = $res_cust->fetch_assoc()) {
                    $row_item["customizations"][] = $row_cust;
                }
                $order["items"][] = $row_item;
            }
            echo json_encode($order);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Order not found"]);
        }
    } else {
        $result = $conn->query("SELECT * FROM orders");
        $orders = [];
        while ($row = $result->fetch_assoc()) {
            $order_id = $row["id"];
            $row["items"] = [];
            $stmt_items = $conn->prepare("SELECT * FROM order_items WHERE order_id = ?");
            $stmt_items->bind_param("s", $order_id);
            $stmt_items->execute();
            $res_items = $stmt_items->get_result();
            while ($row_item = $res_items->fetch_assoc()) {
                $item_id = $row_item["id"];
                $row_item["customizations"] = [];
                $stmt_cust = $conn->prepare("SELECT label, value FROM order_item_customizations WHERE order_item_id = ?");
                $stmt_cust->bind_param("i", $item_id);
                $stmt_cust->execute();
                $res_cust = $stmt_cust->get_result();
                while ($row_cust = $res_cust->fetch_assoc()) {
                    $row_item["customizations"][] = $row_cust;
                }
                $row["items"][] = $row_item;
            }
            $orders[] = $row;
        }
        echo json_encode($orders);
    }
}

function handlePost($conn) {
    $data = json_decode(file_get_contents("php://input"), true);
    $id = "order_" . uniqid();
    $customerId = $data["customerId"] ?? null;
    $customerName = $data["customerName"] ?? null;
    $customerEmail = $data["customerEmail"] ?? null;
    $totalAmount = $data["totalAmount"] ?? null;
    $shippingAddress = $data["shippingAddress"] ?? [];
    $shippingCost = $data["shippingCost"] ?? 0;
    $status = $data["status"] ?? "processing";
    $createdAt = date("Y-m-d H:i:s");
    $items = $data["items"] ?? [];

    if (!$customerId || !$customerName || !$customerEmail || !$totalAmount || empty($items)) {
        http_response_code(400);
        echo json_encode(["message" => "Missing required fields"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare("INSERT INTO orders (id, customer_id, customer_name, customer_email, total_amount, shipping_street, shipping_city, shipping_zip_code, shipping_cost, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("ssssdssdsss", $id, $customerId, $customerName, $customerEmail, $totalAmount, $shippingAddress["street"], $shippingAddress["city"], $shippingAddress["zipCode"], $shippingCost, $status, $createdAt);
        $stmt->execute();

        foreach ($items as $item) {
            $stmt_item = $conn->prepare("INSERT INTO order_items (order_id, product_id, name, quantity, price) VALUES (?, ?, ?, ?, ?)");
            $stmt_item->bind_param("sssid", $id, $item["id"], $item["name"], $item["quantity"], $item["price"]);
            $stmt_item->execute();
            $order_item_id = $conn->insert_id;

            foreach ($item["customizations"] ?? [] as $customization) {
                $stmt_cust = $conn->prepare("INSERT INTO order_item_customizations (order_item_id, label, value) VALUES (?, ?, ?)");
                $stmt_cust->bind_param("iss", $order_item_id, $customization["label"], $customization["value"]);
                $stmt_cust->execute();
            }
        }

        $conn->commit();
        http_response_code(201);
        echo json_encode(["message" => "Order created", "id" => $id]);
    } catch (mysqli_sql_exception $exception) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Error creating order: " . $exception->getMessage()]);
    }
}

function handlePut($conn) {
    $id = $_GET["id"] ?? null;
    $data = json_decode(file_get_contents("php://input"), true);
    $status = $data["status"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "Order ID is required"]);
        return;
    }

    if (!$status) {
        http_response_code(400);
        echo json_encode(["message" => "Status is required"]);
        return;
    }

    $stmt = $conn->prepare("UPDATE orders SET status = ? WHERE id = ?");
    $stmt->bind_param("ss", $status, $id);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(["message" => "Order status updated"]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Order not found or status unchanged"]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error updating order status: " . $conn->error]);
    }
}

function handleDelete($conn) {
    $id = $_GET["id"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "Order ID is required"]);
        return;
    }

    $stmt = $conn->prepare("DELETE FROM orders WHERE id = ?");
    $stmt->bind_param("s", $id);

    if ($stmt->execute()) {
        if ($stmt->affected_rows > 0) {
            echo json_encode(["message" => "Order deleted"]);
        }
        else {
            http_response_code(404);
            echo json_encode(["message" => "Order not found"]);
        }
    } else {
        http_response_code(500);
        echo json_encode(["message" => "Error deleting order: " . $conn->error]);
    }
}

$conn->close();
?>
