import { getCurrentUser, logout } from './auth.js';
import { getAdminProducts, getCategories, saveAdminProduct, deleteAdminProduct, getAdminOrders, updateAdminOrderStatus, updateAdminProductStock } from './api.js';

document.addEventListener('DOMContentLoaded', () => {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') {
        window.location.href = '../admin/index.html';
        return;
    }
    
    initAdminLayout(user);

    const path = window.location.pathname;
    if (path.includes('dashboard.html')) {
        initDashboard();
    } else if (path.includes('products.html')) {
        initProductsPage();
    } else if (path.includes('orders.html')) {
        initOrdersPage();
    } else if (path.includes('stock.html')) {
        initStockPage();
    }
});

function initAdminLayout(user) {
    const sidebar = document.getElementById('admin-sidebar');
    const header = document.getElementById('admin-header');
    const path = window.location.pathname;
    
    if (sidebar) {
        sidebar.innerHTML = `
            <a href="../index.html" class="text-2xl font-bold text-white p-4 text-center border-b border-stone-700">Ane Cortinas</a>
            <nav class="flex-1 mt-6">
                <a href="dashboard.html" class="sidebar-link ${path.includes('dashboard') ? 'active' : ''}">
                    <i data-lucide="layout-dashboard"></i>
                    <span>Dashboard</span>
                </a>
                <a href="products.html" class="sidebar-link ${path.includes('products') ? 'active' : ''}">
                    <i data-lucide="package"></i>
                    <span>Produtos</span>
                </a>
                <a href="orders.html" class="sidebar-link ${path.includes('orders') ? 'active' : ''}">
                    <i data-lucide="shopping-cart"></i>
                    <span>Pedidos</span>
                </a>
                <a href="stock.html" class="sidebar-link ${path.includes('stock') ? 'active' : ''}">
                    <i data-lucide="archive"></i>
                    <span>Estoque</span>
                </a>
            </nav>
            <div class="mt-auto">
                 <a href="#" id="admin-logout-btn" class="sidebar-link">
                    <i data-lucide="log-out"></i>
                    <span>Sair</span>
                </a>
            </div>
        `;
    }
    
    if (header) {
        header.innerHTML = `
             <button id="menu-toggle" class="md:hidden">
                <i data-lucide="menu" class="w-6 h-6"></i>
            </button>
            <div class="flex-1"></div>
            <div class="flex items-center gap-4">
                <span class="font-semibold">${user.name}</span>
                <img class="w-10 h-10 rounded-full" src="https://i.pravatar.cc/100?u=${user.id}" alt="user photo">
            </div>
        `;
    }
    
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
            window.location.href = '../admin/index.html';
        });
    }

    const menuToggle = document.getElementById('menu-toggle');
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('-translate-x-full');
        });
    }

    lucide.createIcons();
}

async function initDashboard() {
    const [products, orders, users] = await Promise.all([getAdminProducts(), getAdminOrders(), []]);
    
    document.getElementById('kpi-sales-today').textContent = `R$ ${(Math.random() * 5000).toFixed(2).replace('.', ',')}`;
    document.getElementById('kpi-pending-orders').textContent = orders.filter(o => o.status === 'processing').length;
    document.getElementById('kpi-new-customers').textContent = Math.floor(Math.random() * 50);
    document.getElementById('kpi-total-products').textContent = products.length;


    const salesCtx = document.getElementById('salesChart').getContext('2d');
    new Chart(salesCtx, {
        type: 'line',
        data: {
            labels: ['D-6', 'D-5', 'D-4', 'D-3', 'D-2', 'Ontem', 'Hoje'],
            datasets: [{
                label: 'Vendas',
                data: Array.from({length: 7}, () => Math.floor(Math.random() * 2000)),
                borderColor: '#a37336',
                backgroundColor: 'rgba(163, 115, 54, 0.1)',
                fill: true,
                tension: 0.3
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
    

    const topProductsCtx = document.getElementById('topProductsChart').getContext('2d');
    const productNames = products.slice(0, 5).map(p => p.name);
    new Chart(topProductsCtx, {
        type: 'bar',
        data: {
            labels: productNames,
            datasets: [{
                label: 'Unidades Vendidas',
                data: Array.from({length: productNames.length}, () => Math.floor(Math.random() * 100)),
                backgroundColor: [
                    'rgba(163, 115, 54, 0.7)',
                    'rgba(120, 113, 108, 0.7)',
                    'rgba(214, 211, 209, 0.7)',
                    'rgba(245, 245, 244, 0.7)',
                    'rgba(68, 64, 60, 0.7)',
                ],
                borderColor: '#44403c',
                borderWidth: 1
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, indexAxis: 'y' }
    });

    lucide.createIcons();
}

async function initProductsPage() {
    const addProductBtn = document.getElementById('add-product-btn');
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelModalBtn = document.getElementById('cancel-modal-btn');

    await loadProductsTable();

    addProductBtn.addEventListener('click', async () => {
        form.reset();
        document.getElementById('product-id').value = '';
        document.getElementById('modal-title').textContent = 'Adicionar Novo Produto';
        await populateCategoryDropdown();
        
        // Configurar valores padrão
        document.getElementById('product-inventoryType').value = 'in_stock';
        document.getElementById('product-quantity').value = '0';
        
        // Gerar SKU automático baseado na data/hora
        const timestamp = new Date().getTime().toString(36).toUpperCase();
        document.getElementById('product-sku').value = `ANC-${timestamp}`;
        
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    });

    const hideModal = () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    };
    closeModalBtn.addEventListener('click', hideModal);
    cancelModalBtn.addEventListener('click', hideModal);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            // Obter valores dos campos
            const name = document.getElementById('product-name').value.trim();
            const sku = document.getElementById('product-sku').value.trim();
            const category_id = document.getElementById('product-category').value;
            const price = document.getElementById('product-price').value;
            const description = document.getElementById('product-description').value.trim();
            const images = document.getElementById('product-images').value
                .split(',')
                .map(url => url.trim())
                .filter(url => url);
            const inventory_type = document.getElementById('product-inventoryType').value;
            const quantity = document.getElementById('product-quantity').value;

            // Validações
            const errors = [];
            if (!name) errors.push('O nome do produto é obrigatório');
            if (!sku) errors.push('O SKU é obrigatório');
            if (!category_id) errors.push('Selecione uma categoria');
            if (!price || parseFloat(price) <= 0) errors.push('O preço deve ser maior que zero');
            
            if (errors.length > 0) {
                throw new Error(errors.join('\\n'));
            }

            const formData = {
                name,
                sku,
                category_id,
                price: parseFloat(price),
                description,
                images,
                inventory_type,
                quantity: parseInt(quantity) || 0,
                is_active: document.getElementById('product-isActive').checked
            };

            // Se existe um ID, adiciona ao formData para edição
            const productId = document.getElementById('product-id').value;
            if (productId) {
                formData.id = productId;
            }

            await saveAdminProduct(formData);
            hideModal();
            form.reset();
            await loadProductsTable();
        } catch (error) {
            console.error('Erro ao salvar produto:', error);
            
            // Tratamento específico para SKU duplicado
            if (error.message.includes('Duplicate entry') && error.message.includes('sku')) {
                alert('Este SKU já está em uso. Por favor, escolha um SKU diferente.');
            } else {
                // Para outros erros, mostra a mensagem específica ou uma mensagem genérica
                const errorMessage = error.message || 'Erro ao salvar o produto. Por favor, tente novamente.';
                alert(errorMessage);
            }
        }
    });
}

async function loadProductsTable() {
    const products = await getAdminProducts();
    const categories = await getCategories();
    const categoriesMap = new Map(categories.map(c => [c.id, c.name]));
    const tableBody = document.getElementById('products-table-body');
    tableBody.innerHTML = products.map(p => `
        <tr class="bg-white border-b hover:bg-stone-50">
            <td class="p-4 flex items-center gap-3">
                <img src="${p.images?.[0] || 'https://placehold.co/40'}" alt="${p.name}" class="w-10 h-10 rounded-md object-cover">
                <span class="font-medium">${p.name || ''}</span>
            </td>
            <td class="p-4">${p.sku || ''}</td>
            <td class="p-4">${categoriesMap.get(p.category_id) || 'N/A'}</td>
            <td class="p-4">R$ ${(parseFloat(p.price) || 0).toFixed(2)}</td>
            <td class="p-4">${p.inventory_type === 'in_stock' ? (p.quantity || 0) : 'Sob Encomenda'}</td>
            <td class="p-4">
                <span class="status-badge ${p.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                    ${p.isActive ? 'Ativo' : 'Inativo'}
                </span>
            </td>
            <td class="p-4 flex gap-2">
                <button class="edit-btn p-1 text-blue-600 hover:text-blue-800" data-id="${p.id}"><i data-lucide="edit" class="w-4 h-4"></i></button>
                <button class="delete-btn p-1 text-red-600 hover:text-red-800" data-id="${p.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
            </td>
        </tr>
    `).join('');
    
    lucide.createIcons();

    document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', handleEditProduct));
    document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', handleDeleteProduct));
}

async function populateCategoryDropdown() {
    const categories = await getCategories();
    const select = document.getElementById('product-category');
    select.innerHTML = categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

async function handleEditProduct(e) {
    const id = e.currentTarget.dataset.id;
    const products = await getAdminProducts();
    const product = products.find(p => p.id === id);
    if (!product) return;

    await populateCategoryDropdown();
    document.getElementById('modal-title').textContent = 'Editar Produto';
    document.getElementById('product-id').value = product.id;
    document.getElementById('product-name').value = product.name;
    document.getElementById('product-sku').value = product.sku;
    document.getElementById('product-category').value = product.category;
    document.getElementById('product-price').value = product.price;
    document.getElementById('product-description').value = product.description;
    document.getElementById('product-images').value = product.images.join(', ');
    document.getElementById('product-inventoryType').value = product.inventoryType;
    document.getElementById('product-quantity').value = product.quantity;
    document.getElementById('product-isActive').checked = product.isActive;

    document.getElementById('product-modal').classList.remove('hidden');
    document.getElementById('product-modal').classList.add('flex');
}

async function handleDeleteProduct(e) {
    const id = e.currentTarget.dataset.id;
    if (confirm('Tem certeza que deseja excluir este produto? A ação não pode ser desfeita.')) {
        await deleteAdminProduct(id);
        await loadProductsTable();
    }
}

async function initOrdersPage() {
    await loadOrdersTable();

    const hideModal = () => {
        document.getElementById('order-detail-modal').classList.add('hidden');
        document.getElementById('order-detail-modal').classList.remove('flex');
    };
    document.getElementById('close-order-modal-btn').addEventListener('click', hideModal);
    document.getElementById('close-order-modal-btn-2').addEventListener('click', hideModal);
}

async function loadOrdersTable() {
    const orders = await getAdminOrders();
    const tableBody = document.getElementById('orders-table-body');

    tableBody.innerHTML = orders.map(order => `
         <tr class="bg-white border-b hover:bg-stone-50">
            <td class="p-4 font-medium">#${order.id.substring(0, 8)}</td>
            <td class="p-4">${new Date(order.createdAt).toLocaleDateString('pt-BR')}</td>
            <td class="p-4">${order.customerName || 'N/A'}</td>
            <td class="p-4">R$ ${order.totalAmount.toFixed(2).replace('.', ',')}</td>
            <td class="p-4">
                <span class="status-badge status-${order.status}">${order.status.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}</span>
            </td>
            <td class="p-4">
                <button class="view-order-btn p-1 text-blue-600 hover:text-blue-800" data-id="${order.id}">
                    <i data-lucide="eye" class="w-4 h-4"></i>
                </button>
            </td>
        </tr>
    `).join('');
    lucide.createIcons();

    document.querySelectorAll('.view-order-btn').forEach(btn => btn.addEventListener('click', handleViewOrder));
}

async function handleViewOrder(e) {
    const id = e.currentTarget.dataset.id;
    const orders = await getAdminOrders();
    const order = orders.find(o => o.id === id);
    if (!order) return;
    
    const statuses = ['pending_payment', 'processing', 'in_production', 'shipped', 'completed', 'canceled'];

    const modalContent = document.getElementById('order-modal-content');
    modalContent.innerHTML = `
        <div class="grid grid-cols-2 gap-4 text-sm">
            <div><strong class="text-stone-500">Cliente:</strong> ${order.customerName}</div>
            <div><strong class="text-stone-500">Email:</strong> ${order.customerEmail}</div>
            <div><strong class="text-stone-500">Endereço:</strong> ${order.shippingAddress.street}, ${order.shippingAddress.city}</div>
            <div><strong class="text-stone-500">Total:</strong> <span class="font-bold">R$ ${order.totalAmount.toFixed(2).replace('.', ',')}</span></div>
        </div>

        <h3 class="font-semibold mt-4 mb-2 border-t pt-3">Itens do Pedido</h3>
        <div class="space-y-2 text-sm">
            ${order.items.map(item => `
                <div class="p-2 bg-stone-50 rounded-md">
                    <p class="font-medium">${item.quantity}x ${item.name}</p>
                    ${item.customizations && item.customizations.length > 0 ? `<div class="text-xs text-stone-600 pl-2 border-l-2 ml-2 mt-1">${item.customizations.map(c => `<div>${c.label}: ${c.value}</div>`).join('')}</div>` : ''}
                </div>
            `).join('')}
        </div>

        <h3 class="font-semibold mt-4 mb-2 border-t pt-3">Atualizar Status</h3>
        <div class="flex gap-2 items-center">
            <select id="order-status-select" class="admin-input flex-grow">
                ${statuses.map(s => `<option value="${s}" ${order.status === s ? 'selected' : ''}>${s.replace(/_/g, ' ').replace(/\\b\\w/g, l => l.toUpperCase())}</option>`).join('')}
            </select>
            <button id="update-status-btn" data-id="${order.id}" class="bg-amber-700 text-white py-2 px-4 rounded-lg hover:bg-amber-600">Atualizar</button>
        </div>
    `;

    document.getElementById('order-modal-title').textContent = `Detalhes do Pedido #${order.id.substring(0,8)}`;
    document.getElementById('order-detail-modal').classList.remove('hidden');
    document.getElementById('order-detail-modal').classList.add('flex');

    document.getElementById('update-status-btn').addEventListener('click', async (e) => {
        const orderId = e.currentTarget.dataset.id;
        const newStatus = document.getElementById('order-status-select').value;
        await updateAdminOrderStatus(orderId, newStatus);
        await loadOrdersTable();
        document.getElementById('order-detail-modal').classList.add('hidden');
    });
}


async function initStockPage() {
    const modal = document.getElementById('stock-modal');
    const form = document.getElementById('stock-form');
    const closeModalBtn = document.getElementById('close-stock-modal-btn');
    const cancelModalBtn = document.getElementById('cancel-stock-modal-btn');
    
    await loadStockTable();

    const hideModal = () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    };
    closeModalBtn.addEventListener('click', hideModal);
    cancelModalBtn.addEventListener('click', hideModal);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const productId = document.getElementById('stock-product-id').value;
        const newQuantity = parseInt(document.getElementById('stock-quantity').value);

        if (productId && !isNaN(newQuantity) && newQuantity >= 0) {
            await updateAdminProductStock(productId, newQuantity);
            hideModal();
            await loadStockTable();
        }
    });
}

async function loadStockTable() {
    const products = await getAdminProducts();
    const stockProducts = products.filter(p => p.inventoryType === 'in_stock');
    const tableBody = document.getElementById('stock-table-body');

    if (stockProducts.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-stone-500">Nenhum produto com controle de estoque.</td></tr>`;
        return;
    }

    tableBody.innerHTML = stockProducts.map(p => {
        let statusBadge;
        if (p.quantity <= 0) {
            statusBadge = `<span class="stock-status-badge stock-out">Sem Estoque</span>`;
        } else if (p.quantity < 10) {
            statusBadge = `<span class="stock-status-badge stock-low">Baixo Estoque</span>`;
        } else {
            statusBadge = `<span class="stock-status-badge stock-ok">Em Estoque</span>`;
        }

        return `
            <tr class="bg-white border-b hover:bg-stone-50">
                <td class="p-4 flex items-center gap-3">
                    <img src="${p.images[0] || 'https://placehold.co/40'}" alt="${p.name}" class="w-10 h-10 rounded-md object-cover">
                    <span class="font-medium">${p.name}</span>
                </td>
                <td class="p-4">${p.sku}</td>
                <td class="p-4 font-bold">${p.quantity}</td>
                <td class="p-4">${statusBadge}</td>
                <td class="p-4">
                    <button class="adjust-stock-btn bg-blue-100 text-blue-700 hover:bg-blue-200 text-xs font-semibold py-1 px-3 rounded-full" data-id="${p.id}">Ajustar</button>
                </td>
            </tr>
        `;
    }).join('');

    document.querySelectorAll('.adjust-stock-btn').forEach(btn => btn.addEventListener('click', handleOpenStockModal));
    lucide.createIcons();
}

async function handleOpenStockModal(e) {
    const id = e.currentTarget.dataset.id;
    const products = await getAdminProducts();
    const product = products.find(p => p.id === id);
    if (!product) return;

    document.getElementById('stock-product-id').value = product.id;
    document.getElementById('stock-product-name').textContent = product.name;
    document.getElementById('stock-quantity').value = product.quantity;

    const modal = document.getElementById('stock-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}
