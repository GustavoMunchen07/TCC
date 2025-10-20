export function createHeader(user, cart) {
    const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    const userActions = user
        ? `
            <div class="relative group">
                <a href="account.html" class="flex items-center gap-2 hover:text-amber-800 transition-colors">
                    <i data-lucide="user-circle-2" class="w-6 h-6"></i>
                    <span class="hidden md:inline">${user.name.split(' ')[0]}</span>
                </a>
                <div class="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none group-hover:pointer-events-auto">
                    <a href="account.html" class="block px-4 py-2 text-sm text-stone-700 hover:bg-stone-100">Minha Conta</a>
                    ${user.role === 'admin' ? '<a href="admin/dashboard.html" class="block px-4 py-2 text-sm text-stone-700 hover:bg-stone-100">Painel Admin</a>' : ''}
                    <a href="#" id="logout-button" class="block px-4 py-2 text-sm text-stone-700 hover:bg-stone-100">Sair</a>
                </div>
            </div>
        `
        : `<a href="login.html" class="flex items-center gap-2 hover:text-amber-800 transition-colors"><i data-lucide="user-circle-2" class="w-6 h-6"></i><span class="hidden md:inline">Login</span></a>`;
    
    return `
        <div class="container mx-auto px-4">
            <div class="flex justify-between items-center py-4">
                <nav class="hidden lg:flex items-center gap-6 text-sm font-medium">
                    <a href="index.html" class="hover:text-amber-800 transition-colors">Início</a>
                    <a href="products.html" class="hover:text-amber-800 transition-colors">Produtos</a>
                    <a href="about.html" class="hover:text-amber-800 transition-colors">Sobre Nós</a>
                </nav>
                <div class="lg:absolute lg:left-1/2 lg:-translate-x-1/2">
                    <a href="index.html" class="text-2xl font-playfair-display font-medium">Ane Cortinas</a>
                </div>
                <div class="flex items-center gap-4">
                    ${userActions}
                    <a href="cart.html" class="relative flex items-center gap-2 hover:text-amber-800 transition-colors">
                        <i data-lucide="shopping-cart" class="w-6 h-6"></i>
                        <span class="hidden md:inline">Carrinho</span>
                        ${cartItemCount > 0 ? `<span class="absolute -top-2 -right-2 bg-amber-800 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">${cartItemCount}</span>` : ''}
                    </a>
                    <button class="lg:hidden" id="mobile-menu-toggle"><i data-lucide="menu"></i></button>
                </div>
            </div>
        </div>
    `;
}

export function createFooter() {
    return `
        <div class="container mx-auto px-4 py-12">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div>
                    <h3 class="text-lg font-playfair-display text-white mb-4">Ane Cortinas</h3>
                    <p class="text-sm">Elegância a cada dobra. Transformando lares com design e sofisticação desde 2010.</p>
                </div>
                <div>
                    <h3 class="font-semibold text-white mb-4">Navegação</h3>
                    <ul class="space-y-2 text-sm">
                        <li><a href="index.html" class="hover:text-white">Início</a></li>
                        <li><a href="products.html" class="hover:text-white">Produtos</a></li>
                        <li><a href="about.html" class="hover:text-white">Sobre Nós</a></li>
                        <li><a href="account.html" class="hover:text-white">Minha Conta</a></li>
                    </ul>
                </div>
                 <div>
                    <h3 class="font-semibold text-white mb-4">Suporte</h3>
                    <ul class="space-y-2 text-sm">
                        <li><a href="#" class="hover:text-white">FAQ</a></li>
                        <li><a href="#" class="hover:text-white">Política de Privacidade</a></li>
                        <li><a href="#" class="hover:text-white">Termos de Serviço</a></li>
                    </ul>
                </div>
                <div>
                    <h3 class="font-semibold text-white mb-4">Conecte-se</h3>
                    <div class="flex gap-4">
                        <a href="#" class="hover:text-white"><i data-lucide="instagram"></i></a>
                        <a href="#" class="hover:text-white"><i data-lucide="facebook"></i></a>
                        <a href="#" class="hover:text-white"><i data-lucide="twitter"></i></a>
                    </div>
                </div>
            </div>
            <div class="border-t border-stone-700 mt-8 pt-6 text-center text-sm">
                <p>&copy; ${new Date().getFullYear()} Ane Cortinas e Decorações LTDA. Todos os direitos reservados.</p>
            </div>
        </div>
    `;
}

export function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'group relative flex flex-col bg-white border border-stone-200/80 rounded-lg overflow-hidden transition-shadow hover:shadow-xl';
    
    card.innerHTML = `
        <div class="overflow-hidden">
            <a href="product_detail.html?id=${product.id}">
                <img src="${product.images[0]}" alt="${product.name}" class="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-500 ease-in-out">
            </a>
        </div>
        <div class="p-4 flex flex-col flex-grow">
            <h3 class="font-semibold text-lg truncate">${product.name}</h3>
            <p class="text-stone-500 text-sm mb-4">${product.inventoryType === 'made_to_order' ? 'Sob medida' : 'Pronta entrega'}</p>
            <div class="mt-auto flex justify-between items-center">
                <p class="font-bold text-xl text-amber-800">
                    ${product.inventoryType === 'made_to_order' ? 'A partir de ' : ''}R$ ${product.price.toFixed(2).replace('.', ',')}
                </p>
                <a href="product_detail.html?id=${product.id}" class="bg-stone-100 text-stone-800 rounded-full p-2 hover:bg-amber-800 hover:text-white transition-colors">
                    <i data-lucide="arrow-right" class="w-5 h-5"></i>
                </a>
            </div>
        </div>
    `;
    return card;
}
