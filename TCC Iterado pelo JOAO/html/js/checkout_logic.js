import { initMain } from './main.js';
import { getCart, clearCart } from './cart.js';
import { getCurrentUser } from './auth.js';
import { saveOrder } from './api.js';

let currentStep = 1;
const user = getCurrentUser();
const cart = getCart();

document.addEventListener('DOMContentLoaded', () => {
    initMain();

    if (!user) {
        window.location.href = 'login.html?redirect=checkout.html';
        return;
    }
    if (cart.length === 0) {
        document.getElementById('checkout-form').innerHTML = `
            <p class="text-center">Seu carrinho está vazio. Adicione produtos para finalizar a compra.</p>
            <a href="products.html" class="mt-4 block text-center text-amber-800 hover:underline">Ver produtos</a>
        `;
        document.getElementById('order-summary').classList.add('hidden');
        return;
    }

    renderOrderSummary();
    renderStepContent();
});

function renderStepContent() {
    const formContainer = document.getElementById('checkout-form');
    let content = '';
    
    switch (currentStep) {
        case 1:
            content = getIdentificationStep();
            break;
        case 2:
            content = getShippingStep();
            break;
        case 3:
            content = getPaymentStep();
            break;
    }
    
    formContainer.innerHTML = content;
    updateStepIndicator();
    attachStepEventListeners();
}

function getIdentificationStep() {
    return `
        <h2 class="text-xl font-semibold mb-4">1. Identificação e Endereço</h2>
        <form id="identification-form">
            <div class="grid grid-cols-1 gap-4">
                <div>
                    <label for="name" class="block text-sm font-medium text-stone-700 mb-1">Nome Completo</label>
                    <input type="text" id="name" class="form-input" value="${user.name || ''}" required>
                </div>
                 <div>
                    <label for="email" class="block text-sm font-medium text-stone-700 mb-1">Email</label>
                    <input type="email" id="email" class="form-input" value="${user.email || ''}" required disabled>
                </div>
                <div>
                    <label for="street" class="block text-sm font-medium text-stone-700 mb-1">Endereço</label>
                    <input type="text" id="street" class="form-input" placeholder="Rua, Av, etc." required>
                </div>
                <div class="grid grid-cols-2 gap-4">
                     <div>
                        <label for="city" class="block text-sm font-medium text-stone-700 mb-1">Cidade</label>
                        <input type="text" id="city" class="form-input" required>
                    </div>
                     <div>
                        <label for="zip" class="block text-sm font-medium text-stone-700 mb-1">CEP</label>
                        <input type="text" id="zip" class="form-input" placeholder="00000-000" required>
                    </div>
                </div>
            </div>
            <button type="submit" class="mt-6 w-full btn-primary">Continuar para Entrega</button>
        </form>
    `;
}

function getShippingStep() {
    return `
        <h2 class="text-xl font-semibold mb-4">2. Método de Entrega</h2>
        <div class="space-y-4">
            <label class="flex items-center p-4 border rounded-md cursor-pointer has-[:checked]:bg-amber-50 has-[:checked]:border-amber-700">
                <input type="radio" name="shipping" value="standard" class="h-4 w-4 text-amber-800 focus:ring-amber-800" checked>
                <div class="ml-4 flex-grow">
                    <p class="font-semibold">Entrega Padrão</p>
                    <p class="text-sm text-stone-600">Receba em 5-7 dias úteis</p>
                </div>
                <p class="font-semibold">R$ 25,00</p>
            </label>
        </div>
        <div class="flex gap-4 mt-6">
            <button id="back-btn" class="w-full bg-stone-200 text-stone-800 font-semibold py-2.5 px-4 rounded-md hover:bg-stone-300">Voltar</button>
            <button id="next-btn" class="w-full btn-primary">Continuar para Pagamento</button>
        </div>
    `;
}

function getPaymentStep() {
    return `
        <h2 class="text-xl font-semibold mb-4">3. Pagamento</h2>
        <p class="text-sm text-center text-stone-500 mb-4">Esta é uma simulação. Nenhum dado de pagamento real é necessário.</p>
        <div class="space-y-4">
             <div>
                <label for="card-name" class="block text-sm font-medium text-stone-700 mb-1">Nome no Cartão</label>
                <input type="text" id="card-name" class="form-input" value="Cliente Teste">
            </div>
             <div>
                <label for="card-number" class="block text-sm font-medium text-stone-700 mb-1">Número do Cartão</label>
                <input type="text" id="card-number" class="form-input" value="**** **** **** 1234">
            </div>
            <div class="grid grid-cols-2 gap-4">
                 <div>
                    <label for="card-expiry" class="block text-sm font-medium text-stone-700 mb-1">Validade</label>
                    <input type="text" id="card-expiry" class="form-input" value="12/28">
                </div>
                 <div>
                    <label for="card-cvc" class="block text-sm font-medium text-stone-700 mb-1">CVC</label>
                    <input type="text" id="card-cvc" class="form-input" value="123">
                </div>
            </div>
        </div>
         <div class="flex gap-4 mt-6">
            <button id="back-btn" class="w-full bg-stone-200 text-stone-800 font-semibold py-2.5 px-4 rounded-md hover:bg-stone-300">Voltar</button>
            <button id="finish-btn" class="w-full btn-primary">Finalizar Pedido</button>
        </div>
    `;
}


function renderOrderSummary() {
    const summaryContainer = document.getElementById('order-summary').firstElementChild;
    let subtotal = 0;
    const itemsHtml = cart.map(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        return `
            <div class="flex justify-between items-start py-2">
                <div class="flex gap-2">
                    <span class="font-bold">${item.quantity}x</span>
                    <div>
                        <p>${item.name}</p>
                        ${item.customizations.map(c => `<p class="text-xs text-stone-500">${c.label}: ${c.value}</p>`).join('')}
                    </div>
                </div>
                <p>R$ ${itemTotal.toFixed(2).replace('.', ',')}</p>
            </div>
        `;
    }).join('');

    const shipping = 25.00;
    const total = subtotal + shipping;

    summaryContainer.innerHTML = `
        <h2 class="text-xl font-semibold mb-4 border-b pb-2">Resumo do Pedido</h2>
        <div class="space-y-2 divide-y">
            ${itemsHtml}
        </div>
        <div class="mt-4 pt-4 border-t space-y-2">
            <div class="flex justify-between">
                <span>Subtotal</span>
                <span>R$ ${subtotal.toFixed(2).replace('.', ',')}</span>
            </div>
            <div class="flex justify-between">
                <span>Frete</span>
                <span>R$ ${shipping.toFixed(2).replace('.', ',')}</span>
            </div>
            <div class="flex justify-between font-bold text-lg pt-2 mt-2 border-t">
                <span>Total</span>
                <span>R$ ${total.toFixed(2).replace('.', ',')}</span>
            </div>
        </div>
    `;
}

function updateStepIndicator() {
    document.querySelectorAll('.step').forEach(stepEl => {
        const stepNum = parseInt(stepEl.dataset.step);
        if (stepNum <= currentStep) {
            stepEl.classList.add('active');
        } else {
            stepEl.classList.remove('active');
        }
    });
}

function attachStepEventListeners() {
    const identificationForm = document.getElementById('identification-form');
    if (identificationForm) {
        identificationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            currentStep = 2;
            renderStepContent();
        });
    }

    const backBtn = document.getElementById('back-btn');
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            currentStep--;
            renderStepContent();
        });
    }
    
    const nextBtn = document.getElementById('next-btn');
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentStep++;
            renderStepContent();
        });
    }

    const finishBtn = document.getElementById('finish-btn');
    if(finishBtn) {
        finishBtn.addEventListener('click', async () => {
            const summaryContainer = document.getElementById('order-summary');
            const totalText = summaryContainer.querySelector('.font-bold.text-lg span:last-child').textContent;
            const totalAmount = parseFloat(totalText.replace('R$', '').trim().replace('.', '').replace(',', '.'));

            const newOrder = {
                id: `order_${Date.now()}`,
                customerId: user.id,
                customerName: document.getElementById('name').value,
                customerEmail: user.email,
                items: cart,
                totalAmount: totalAmount,
                shippingAddress: {
                    street: document.getElementById('street').value,
                    city: document.getElementById('city').value,
                    zipCode: document.getElementById('zip').value
                },
                shippingCost: 25.00,
                status: 'processing',
                createdAt: new Date().toISOString()
            };

            await saveOrder(newOrder);

            clearCart();
            document.getElementById('success-modal').classList.add('flex');
            document.getElementById('success-modal').classList.remove('hidden');
            lucide.createIcons();
            initMain();
        });
    }
}
