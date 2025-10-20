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
        $stmt = $conn->prepare("SELECT p.*, c.name as category_name, CAST(p.price AS FLOAT) as price FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();
        $result = $stmt->get_result();
        $product = $result->fetch_assoc();

        if ($product) {
            $product["images"] = [];
            $stmt_img = $conn->prepare("SELECT image_url FROM product_images WHERE product_id = ?");
            $stmt_img->bind_param("s", $id);
            $stmt_img->execute();
            $res_img = $stmt_img->get_result();
            while ($row_img = $res_img->fetch_assoc()) {
                $product["images"][] = $row_img["image_url"];
            }

            $product["tags"] = [];
            $stmt_tag = $conn->prepare("SELECT tag FROM product_tags WHERE product_id = ?");
            $stmt_tag->bind_param("s", $id);
            $stmt_tag->execute();
            $res_tag = $stmt_tag->get_result();
            while ($row_tag = $res_tag->fetch_assoc()) {
                $product["tags"][] = $row_tag["tag"];
            }

            $product["customizableAttributes"] = [];
            $stmt_attr = $conn->prepare("SELECT id, label, type, price_per_unit FROM customizable_attributes WHERE product_id = ?");
            $stmt_attr->bind_param("s", $id);
            $stmt_attr->execute();
            $res_attr = $stmt_attr->get_result();
            while ($row_attr = $res_attr->fetch_assoc()) {
                $attr_id = $row_attr["id"];
                $row_attr["options"] = [];
                $stmt_opt = $conn->prepare("SELECT name, price_modifier FROM attribute_options WHERE attribute_id = ?");
                $stmt_opt->bind_param("i", $attr_id);
                $stmt_opt->execute();
                $res_opt = $stmt_opt->get_result();
                while ($row_opt = $res_opt->fetch_assoc()) {
                    $row_attr["options"][] = $row_opt;
                }
                $product["customizableAttributes"][] = $row_attr;
            }

            echo json_encode($product);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Product not found"]);
        }
    } else {
        $result = $conn->query("SELECT p.*, c.name as category_name, CAST(p.price AS FLOAT) as price FROM products p LEFT JOIN categories c ON p.category_id = c.id");
        $products = [];
        while ($row = $result->fetch_assoc()) {
            $product_id = $row["id"];
            $row["images"] = [];
            $stmt_img = $conn->prepare("SELECT image_url FROM product_images WHERE product_id = ?");
            $stmt_img->bind_param("s", $product_id);
            $stmt_img->execute();
            $res_img = $stmt_img->get_result();
            while ($row_img = $res_img->fetch_assoc()) {
                $row["images"][] = $row_img["image_url"];
            }

            $row["tags"] = [];
            $stmt_tag = $conn->prepare("SELECT tag FROM product_tags WHERE product_id = ?");
            $stmt_tag->bind_param("s", $product_id);
            $stmt_tag->execute();
            $res_tag = $stmt_tag->get_result();
            while ($row_tag = $res_tag->fetch_assoc()) {
                $row["tags"][] = $row_tag["tag"];
            }

            $row["customizableAttributes"] = [];
            $stmt_attr = $conn->prepare("SELECT id, label, type, price_per_unit FROM customizable_attributes WHERE product_id = ?");
            $stmt_attr->bind_param("s", $product_id);
            $stmt_attr->execute();
            $res_attr = $stmt_attr->get_result();
            while ($row_attr = $res_attr->fetch_assoc()) {
                $attr_id = $row_attr["id"];
                $row_attr["options"] = [];
                $stmt_opt = $conn->prepare("SELECT name, price_modifier FROM attribute_options WHERE attribute_id = ?");
                $stmt_opt->bind_param("i", $attr_id);
                $stmt_opt->execute();
                $res_opt = $stmt_opt->get_result();
                while ($row_opt = $res_opt->fetch_assoc()) {
                    $row_attr["options"][] = $row_opt;
                }
                $row["customizableAttributes"][] = $row_attr;
            }
            $products[] = $row;
        }
        echo json_encode($products);
    }
}

function handlePost($conn) {
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Gerar ID único para o novo produto
    $id = "prod_" . uniqid();
    
    $name = $data["name"] ?? null;
    $sku = $data["sku"] ?? null;
    $description = $data["description"] ?? null;
    $price = $data["price"] ?? null;
    $category_id = $data["category_id"] ?? null;
    $inventory_type = $data["inventory_type"] ?? "in_stock";
    $quantity = $data["quantity"] ?? 0;
    $is_active = true;
    $images = $data["images"] ?? [];
    $tags = $data["tags"] ?? [];
    $customizableAttributes = $data["customizableAttributes"] ?? [];

    // Verificar se o SKU já existe
    if ($sku) {
        $stmt = $conn->prepare("SELECT COUNT(*) as count FROM products WHERE sku = ?");
        $stmt->bind_param("s", $sku);
        $stmt->execute();
        $result = $stmt->get_result();
        $row = $result->fetch_assoc();
        
        if ($row['count'] > 0) {
            http_response_code(400);
            echo json_encode(["message" => "Este SKU já está em uso"]);
            return;
        }
    }

    if (!$name || !$price || !$category_id) {  // Removido SKU da validação obrigatória
        http_response_code(400);
        echo json_encode(["message" => "Missing required fields: name, price, and category_id are required"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare("INSERT INTO products (id, name, sku, description, price, category_id, inventory_type, quantity, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("ssssdssis", $id, $name, $sku, $description, $price, $category_id, $inventory_type, $quantity, $is_active);
        $stmt->execute();

        foreach ($images as $image_url) {
            $stmt_img = $conn->prepare("INSERT INTO product_images (product_id, image_url) VALUES (?, ?)");
            $stmt_img->bind_param("ss", $id, $image_url);
            $stmt_img->execute();
        }

        foreach ($tags as $tag) {
            $stmt_tag = $conn->prepare("INSERT INTO product_tags (product_id, tag) VALUES (?, ?)");
            $stmt_tag->bind_param("ss", $id, $tag);
            $stmt_tag->execute();
        }

        foreach ($customizableAttributes as $attr) {
            $stmt_attr = $conn->prepare("INSERT INTO customizable_attributes (product_id, label, type, price_per_unit) VALUES (?, ?, ?, ?)");
            $stmt_attr->bind_param("sssd", $id, $attr["label"], $attr["type"], $attr["pricePerUnit"] ?? null);
            $stmt_attr->execute();
            $attribute_id = $conn->insert_id;

            foreach ($attr["options"] ?? [] as $option) {
                $stmt_opt = $conn->prepare("INSERT INTO attribute_options (attribute_id, name, price_modifier) VALUES (?, ?, ?)");
                $stmt_opt->bind_param("isd", $attribute_id, $option["name"], $option["priceModifier"] ?? 0);
                $stmt_opt->execute();
            }
        }

        $conn->commit();
        http_response_code(201);
        echo json_encode(["message" => "Product created", "id" => $id]);
    } catch (mysqli_sql_exception $exception) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Error creating product: " . $exception->getMessage()]);
    }
}

function handlePut($conn) {
    $id = $_GET["id"] ?? null;
    $data = json_decode(file_get_contents("php://input"), true);

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "Product ID is required"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $fields = [];
        $params = [];
        $types = "";

        if (isset($data["name"])) { $fields[] = "name = ?"; $params[] = $data["name"]; $types .= "s"; }
        if (isset($data["sku"])) { 
            // Verificar se o SKU já existe e não pertence ao produto atual
            $stmt = $conn->prepare("SELECT COUNT(*) as count FROM products WHERE sku = ? AND id != ?");
            $stmt->bind_param("ss", $data["sku"], $id);
            $stmt->execute();
            $result = $stmt->get_result();
            $row = $result->fetch_assoc();
            
            if ($row['count'] > 0) {
                http_response_code(400);
                echo json_encode(["message" => "Este SKU já está em uso"]);
                return;
            }
            
            $fields[] = "sku = ?"; 
            $params[] = $data["sku"]; 
            $types .= "s"; 
        }
        if (isset($data["description"])) { $fields[] = "description = ?"; $params[] = $data["description"]; $types .= "s"; }
        if (isset($data["price"])) { $fields[] = "price = ?"; $params[] = $data["price"]; $types .= "d"; }
        if (isset($data["category_id"])) { $fields[] = "category_id = ?"; $params[] = $data["category_id"]; $types .= "s"; }
        if (isset($data["inventory_type"])) { $fields[] = "inventory_type = ?"; $params[] = $data["inventory_type"]; $types .= "s"; }
        if (isset($data["quantity"])) { $fields[] = "quantity = ?"; $params[] = $data["quantity"]; $types .= "i"; }
        if (isset($data["is_active"])) { $fields[] = "is_active = ?"; $params[] = $data["is_active"]; $types .= "i"; }

        if (!empty($fields)) {
            $query = "UPDATE products SET " . implode(", ", $fields) . " WHERE id = ?";
            $params[] = $id;
            $types .= "s";
            $stmt = $conn->prepare($query);
            $stmt->bind_param($types, ...$params);
            $stmt->execute();
        }

        // Update images
        if (isset($data["images"])) {
            $conn->query("DELETE FROM product_images WHERE product_id = '".$conn->real_escape_string($id)."'");
            foreach ($data["images"] as $image_url) {
                $stmt_img = $conn->prepare("INSERT INTO product_images (product_id, image_url) VALUES (?, ?)");
                $stmt_img->bind_param("ss", $id, $image_url);
                $stmt_img->execute();
            }
        }

        // Update tags
        if (isset($data["tags"])) {
            $conn->query("DELETE FROM product_tags WHERE product_id = '".$conn->real_escape_string($id)."'");
            foreach ($data["tags"] as $tag) {
                $stmt_tag = $conn->prepare("INSERT INTO product_tags (product_id, tag) VALUES (?, ?)");
                $stmt_tag->bind_param("ss", $id, $tag);
                $stmt_tag->execute();
            }
        }

        // Update customizable attributes
        if (isset($data["customizableAttributes"])) {
            $conn->query("DELETE FROM attribute_options WHERE attribute_id IN (SELECT id FROM customizable_attributes WHERE product_id = '".$conn->real_escape_string($id)."')");
            $conn->query("DELETE FROM customizable_attributes WHERE product_id = '".$conn->real_escape_string($id)."'");
            foreach ($data["customizableAttributes"] as $attr) {
                $stmt_attr = $conn->prepare("INSERT INTO customizable_attributes (product_id, label, type, price_per_unit) VALUES (?, ?, ?, ?)");
                $stmt_attr->bind_param("sssd", $id, $attr["label"], $attr["type"], $attr["pricePerUnit"] ?? null);
                $stmt_attr->execute();
                $attribute_id = $conn->insert_id;

                foreach ($attr["options"] ?? [] as $option) {
                    $stmt_opt = $conn->prepare("INSERT INTO attribute_options (attribute_id, name, price_modifier) VALUES (?, ?, ?)");
                    $stmt_opt->bind_param("isd", $attribute_id, $option["name"], $option["priceModifier"] ?? 0);
                    $stmt_opt->execute();
                }
            }
        }

        $conn->commit();
        if ($stmt->affected_rows > 0 || (isset($data["images"]) && !empty($data["images"])) || (isset($data["tags"]) && !empty($data["tags"])) || (isset($data["customizableAttributes"]) && !empty($data["customizableAttributes"]))) {
            echo json_encode(["message" => "Product updated"]);
        } else {
            http_response_code(404);
            echo json_encode(["message" => "Product not found or no changes made"]);
        }
    } catch (mysqli_sql_exception $exception) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Error updating product: " . $exception->getMessage()]);
    }
}

function handleDelete($conn) {
    $id = $_GET["id"] ?? null;

    if (!$id) {
        http_response_code(400);
        echo json_encode(["message" => "Product ID is required"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare("DELETE FROM products WHERE id = ?");
        $stmt->bind_param("s", $id);
        $stmt->execute();

        if ($stmt->affected_rows > 0) {
            $conn->commit();
            echo json_encode(["message" => "Product deleted"]);
        } else {
            $conn->rollback();
            http_response_code(404);
            echo json_encode(["message" => "Product not found"]);
        }
    } catch (mysqli_sql_exception $exception) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(["message" => "Error deleting product: " . $exception->getMessage()]);
    }
}

$conn->close();
?>
