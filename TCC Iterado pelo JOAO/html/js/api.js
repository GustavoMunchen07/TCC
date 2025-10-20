function computeBasePath() {
    const baseEl = document.querySelector('base');
    let path;
    if (baseEl && baseEl.href) {
        path = new URL('../backend/', baseEl.href).toString();
    } else {
        path = window.location.origin + '/backend/';
    }
    return path;
}

const BASE_PATH = computeBasePath();

async function apiRequest(endpoint, method = 'GET', data = null, urlParams = '') {
    const url = `${BASE_PATH}${endpoint}.php${urlParams}`;
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`API request to ${url} failed:`, error);
        throw error;
    }
}

export async function getProducts() {
    return apiRequest('products');
}

export async function getProductById(id) {
    const products = await apiRequest('products');
    return products.find(product => product.id === id);
}

export async function getCategories() {
    return apiRequest('categories');
}

export async function getUsers() {
    return apiRequest('users');
}

export async function getOrders(userId = null) {
    const orders = await apiRequest('orders');
    return userId ? orders.filter(order => order.customerId === userId) : orders;
}

export async function getAdminProducts() {
    return apiRequest('products');
}

export async function saveAdminProduct(product) {
    if (product.id) {
        // Update existing product
        await apiRequest('products', 'PUT', product, `?id=${product.id}`);
    } else {
        // New product
        await apiRequest('products', 'POST', product);
    }
    return product;
}

export async function deleteAdminProduct(productId) {
    await apiRequest('products', 'DELETE', null, `?id=${productId}`);
    return { success: true };
}

export async function updateAdminProductStock(productId, quantity) {
    await apiRequest('products', 'PUT', { quantity }, `?id=${productId}`);
    return { success: true };
}

export async function getAdminOrders() {
    return apiRequest('orders');
}

export async function updateAdminOrderStatus(orderId, status) {
    await apiRequest('orders', 'PUT', { status }, `?id=${orderId}`);
    return { success: true };
}

export async function saveOrder(order) {
    const result = await apiRequest('orders', 'POST', order);
    return result;
}

export async function saveUser(user) {
    if (user.id) {
        // Update existing user
        await apiRequest('users', 'PUT', user, `?id=${user.id}`);
    } else {
        // New user
        await apiRequest('users', 'POST', user);
    }
    return user;
}

export async function deleteUser(userId) {
    await apiRequest('users', 'DELETE', null, `?id=${userId}`);
    return { success: true };
}

export async function saveCategory(category) {
    if (category.id) {
        // Update existing category
        await apiRequest('categories', 'PUT', category, `?id=${category.id}`);
    } else {
        // New category
        await apiRequest('categories', 'POST', category);
    }
    return category;
}

export async function deleteCategory(categoryId) {
    await apiRequest('categories', 'DELETE', null, `?id=${categoryId}`);
    return { success: true };
}

