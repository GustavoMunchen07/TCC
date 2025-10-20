import { initMain } from './main.js';
import { getProductById } from './api.js';
import { addToCart } from './cart.js';

let currentProduct = null;
let currentPrice = 0;

document.addEventListener('DOMContentLoaded', async () => {
    initMain();

    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');
    const container = document.getElementById('product-detail-container');

    if (!productId) {
        container.innerHTML = '<p class="text-center text-red-500">Produto não encontrado.</p>';
        return;
    }

    currentProduct = await getProductById(productId);

    if (!currentProduct) {
        container.innerHTML = '<p class="text-center text-red-500">Produto não encontrado.</p>';
        return;
    }

    currentPrice = currentProduct.price;
    renderProductDetail();
});

function renderProductDetail() {
    const container = document.getElementById('product-detail-container');

    let customizationHtml = '';
    if (currentProduct.customizableAttributes && currentProduct.customizableAttributes.length > 0) {
        customizationHtml = currentProduct.customizableAttributes.map(attr => {
            let inputHtml = '';
            switch (attr.type) {
                case 'select':
                    inputHtml = `
                        <select id="attr-${attr.label.replace(/\s+/g, '-')}" data-label="${attr.label}" class="form-input customization-input">
                            ${attr.options.map(opt => `<option value="${opt.name}" data-price-modifier="${opt.priceModifier}">${opt.name}</option>`).join('')}
                        </select>
                    `;
                    break;
                case 'number':
                    inputHtml = `<input type="number" id="attr-${attr.label.replace(/\s+/g, '-')}" data-label="${attr.label}" data-price-per-unit="${attr.pricePerUnit || 0}" min="50" value="100" class="form-input customization-input">`;
                    break;
                default:
                    inputHtml = `<input type="text" id="attr-${attr.label.replace(/\s+/g, '-')}" data-label="${attr.label}" class="form-input customization-input">`;
            }
            return `
                <div class="mb-4">
                    <label for="attr-${attr.label.replace(/\s+/g, '-')}" class="block text-sm font-medium text-stone-700 mb-1">${attr.label}</label>
                    ${inputHtml}
                </div>
            `;
        }).join('');
    }

    container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-16">
            <div>
                <img src="${currentProduct.images[0]}" alt="${currentProduct.name}" class="w-full h-auto object-cover rounded-lg shadow-lg">
            </div>
            <div>
                <h1 class="text-3xl md:text-4xl font-playfair-display mb-2">${currentProduct.name}</h1>
                <p class="text-stone-500 mb-4">SKU: ${currentProduct.sku}</p>
                
                <p class="text-3xl font-semibold text-amber-800 mb-6" id="product-price">
                    R$ ${currentProduct.price.toFixed(2).replace('.', ',')}
                </p>

                <div class="prose max-w-none text-stone-600 mb-6">
                    <p>${currentProduct.description}</p>
                </div>
                
                <div id="customization-form">${customizationHtml}</div>
                
                <div class="flex items-center gap-4 mt-6">
                    <div class="flex items-center border rounded-md">
                        <button id="qty-minus" class="p-3">-</button>
                        <input id="quantity" type="text" value="1" class="w-12 text-center border-l border-r" readonly>
                        <button id="qty-plus" class="p-3">+</button>
                    </div>
                    <button id="add-to-cart-btn" class="flex-grow btn-primary flex items-center justify-center gap-2">
                        <i data-lucide="shopping-cart" class="w-5 h-5"></i>
                        Adicionar ao Carrinho
                    </button>
                </div>
            </div>
        </div>
    `;

    lucide.createIcons();
    attachEventListeners();
    updatePrice();
}

function attachEventListeners() {
    document.querySelectorAll('.customization-input').forEach(input => {
        input.addEventListener('change', updatePrice);
        input.addEventListener('input', updatePrice);
    });

    document.getElementById('qty-minus').addEventListener('click', () => {
        const qtyInput = document.getElementById('quantity');
        let qty = parseInt(qtyInput.value);
        if (qty > 1) {
            qtyInput.value = qty - 1;
        }
    });

    document.getElementById('qty-plus').addEventListener('click', () => {
        const qtyInput = document.getElementById('quantity');
        qtyInput.value = parseInt(qtyInput.value) + 1;
    });

    document.getElementById('add-to-cart-btn').addEventListener('click', handleAddToCart);
}

function updatePrice() {
    let price = currentProduct.price;
    document.querySelectorAll('.customization-input').forEach(input => {
        if (input.tagName === 'SELECT') {
            const selectedOption = input.options[input.selectedIndex];
            price += parseFloat(selectedOption.dataset.priceModifier || 0);
        } else if (input.type === 'number') {
            const value = parseFloat(input.value) || 0;
            const pricePerUnit = parseFloat(input.dataset.pricePerUnit || 0);
            price += value * pricePerUnit;
        }
    });
    currentPrice = price;
    document.getElementById('product-price').textContent = `R$ ${price.toFixed(2).replace('.', ',')}`;
}

function handleAddToCart() {
    const customizations = [];
    document.querySelectorAll('.customization-input').forEach(input => {
        customizations.push({
            label: input.dataset.label,
            value: input.value
        });
    });

    const item = {
        id: currentProduct.id,
        name: currentProduct.name,
        price: currentPrice,
        quantity: parseInt(document.getElementById('quantity').value),
        customizations: customizations
    };

    addToCart(item);
    showToast();

    initMain();
}

function showToast() {
    const toast = document.getElementById('toast');
    toast.classList.remove('opacity-0', 'translate-y-3');
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-3');
    }, 3000);
}
