Projeto TCC - Loja Virtual com CRUD PHP e MySQL

Este projeto consiste em uma loja virtual desenvolvida para um Trabalho de Conclusão de Curso (TCC), que foi atualizada para utilizar um backend PHP com um banco de dados MySQL, implementando operações CRUD (Create, Read, Update, Delete) completas para usuários, categorias, produtos e pedidos.

Pré-requisitos

Para executar este projeto, você precisará ter os seguintes softwares instalados em seu ambiente:

Servidor Web Apache: Versão 2.4 ou superior.
PHP: Versão 8.1 ou superior, com as extensões php-mysql e php-json ativadas.
MySQL Server: Versão 8.0 ou superior.
phpMyAdmin (Opcional): Para gerenciamento visual do banco de dados.

Instalação e Configuração

Siga os passos abaixo para configurar e executar o projeto.

1. Configuração do Banco de Dados MySQL

Acessar o MySQL como root (ou usuário com privilégios administrativos):

Copiar código
sudo mysql
Criar um novo usuário e banco de dados para o projeto:

Copiar código
CREATE DATABASE IF NOT EXISTS tcc_database;
CREATE USER 'tcc_user'@'localhost' IDENTIFIED BY 'tcc_password';
GRANT ALL PRIVILEGES ON tcc_database.* TO 'tcc_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
*Substitua tcc_user e tcc_password por credenciais mais seguras em um ambiente de produção.

Importar o esquema do banco de dados:
O arquivo database_schema.sql contém a estrutura das tabelas necessárias para o projeto. Execute o seguinte comando para importá-lo:

Copiar código
mysql -u tcc_user -ptcc_password tcc_database < /caminho/para/o/projeto/TCC/database_schema.sql
*Certifique-se de substituir /caminho/para/o/projeto/TCC/ pelo caminho real onde você extraiu o projeto.

2. Configuração do Servidor Web Apache

Mover os arquivos do projeto para o diretório web do Apache:
O diretório padrão para arquivos web no Apache é /var/www/html/. Mova todo o conteúdo da pasta TCC para lá:

Copiar código
sudo mv /caminho/para/o/projeto/TCC/* /var/www/html/
*Novamente, substitua /caminho/para/o/projeto/TCC/ pelo caminho real.

Ativar o módulo mod_rewrite do Apache:
Este módulo é necessário para que as URLs amigáveis do backend PHP funcionem corretamente.

Copiar código
sudo a2enmod rewrite
sudo systemctl restart apache2
Configurar o arquivo config.php:
O arquivo /var/www/html/backend/config.php já deve estar configurado com as credenciais do banco de dados criadas no passo 1. Verifique se as informações estão corretas:

Copiar código
<?php
define("DB_SERVER", "localhost");
define("DB_USERNAME", "tcc_user");
define("DB_PASSWORD", "tcc_password");
define("DB_NAME", "tcc_database");

$conn = new mysqli(DB_SERVER, DB_USERNAME, DB_PASSWORD, DB_NAME);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
?>
3. Acesso ao Projeto

Após seguir todos os passos, você poderá acessar o projeto através do seu navegador web, navegando para:

http://localhost/

Ou, se você configurou um Virtual Host, use o domínio correspondente.

Estrutura do Projeto

index.html: Página inicial da loja.
admin/: Páginas de administração (dashboard, produtos, pedidos, etc.).
css/: Arquivos de estilo CSS.
js/: Arquivos JavaScript do frontend, incluindo api.js que agora interage com o backend PHP.
backend/: Contém os arquivos PHP para as operações CRUD (users.php, categories.php, products.php, orders.php) e o arquivo de configuração do banco de dados (config.php).
database_schema.sql: Arquivo SQL com a estrutura do banco de dados.

Uso das APIs (Backend PHP)

As APIs RESTful foram implementadas nos arquivos PHP dentro da pasta backend/. Você pode interagir com elas usando requisições HTTP (GET, POST, PUT, DELETE).

Exemplos:

Listar Produtos: GET http://localhost/backend/products.php
Obter Produto por ID: GET http://localhost/backend/products.php?id=prod_123
Criar Usuário: POST http://localhost/backend/users.php com JSON no corpo da requisição.
Atualizar Status do Pedido: PUT http://localhost/backend/orders.php?id=order_456 com JSON {"status": "completed"} no corpo da requisição.

---

Autor: Manus AI
Data: 10 de Outubro de 2025
