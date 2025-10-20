<?php
require_once 'config.php';

$conn = new mysqli(DB_SERVER, DB_USERNAME, DB_PASSWORD, DB_NAME);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

$sql = file_get_contents('initial_categories.sql');

if ($conn->multi_query($sql)) {
    echo "Categorias inseridas com sucesso!";
} else {
    echo "Erro ao inserir categorias: " . $conn->error;
}

$conn->close();