// Инициализация Telegram Web App
window.Telegram.WebApp.ready();
window.Telegram.WebApp.expand();

// Глобальные переменные
let products = [];
let favorites = new Set();
let currentEditId = null;
let photoData = null;

// Элементы DOM
const tabs = document.querySelectorAll('.tab-btn');
const adminTabs = document.querySelectorAll('.admin-tab-btn');
const sections = document.querySelectorAll('.section');
const productsGrid = document.getElementById('products-grid');
const favoritesList = document.getElementById('favorites-list');
const adminProductsList = document.getElementById('admin-products-list');
const addProductForm = document.getElementById('add-product-form');
const editProductForm = document.getElementById('edit-product-form');
const categoryFilter = document.getElementById('category-filter');
const searchInput = document.getElementById('search-input');
const photoModal = document.getElementById('photo-modal');

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    setupEventListeners();
});

// Загрузка товаров из localStorage
function loadProducts() {
    const savedProducts = localStorage.getItem('products');
    if (savedProducts) {
        products = JSON.parse(savedProducts);
    } else {
        // Демо-данные для первого запуска
        products = [
            { id: 1, name: 'Летнее платье', category: 'women', price: 2500, description: 'Нежное летнее платье из хлопка', photo: null },
            { id: 2, name: 'Джинсовая куртка', category: 'men', price: 3800, description: 'Классическая джинсовка универсального кроя', photo: null },
            { id: 3, name: 'Сумка-шоппер', category: 'accessories', price: 1500, description: 'Экологичная сумка из переработанного материала', photo: null }
        ];
    }
    renderProducts();
}

// Сохранение товаров в localStorage
function saveProducts() {
    localStorage.setItem('products', JSON.stringify(products));
    renderProducts();
}

// Отрисовка всех товаров
function renderProducts() {
    const searchTerm = searchInput.value.toLowerCase();
    const category = categoryFilter.value;

    // Фильтрация
    let filtered = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm);
        const matchesCategory = !category || product.category === category;
        return matchesSearch && matchesCategory;
    });

    // Отрисовка витрины
    if (productsGrid) {
        productsGrid.innerHTML = filtered.map(product => `
            <div class="product-card" data-id="${product.id}">
                ${product.photo ? `<img src="${photoData || 'https://via.placeholder.com/300'}" alt="${product.name}" class="product-photo">` : '<div class="product-photo"></div>'}
                <button class="favorite-btn ${favorites.has(product.id) ? 'active' : ''}" onclick="toggleFavorite(${product.id})">❤️</button>
                <div class="product-info">
                    <h3 class="product-name">${escapeHtml(product.name)}</h3>
                    <p class="product-price">${formatPrice(product.price)} ₽</p>
                    <p style="font-size: 0.8rem; color: #666;">${escapeHtml(product.description)}</p>
                </div>
            </div>
        `).join('');

        // Добавление клика по карточке
        document.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.classList.contains('favorite-btn')) {
                    const productId = parseInt(card.dataset.id);
                    addToCart(productId);
                }
            });
        });
    }

    // Отрисовка избранного
    if (favoritesList) {
        const favoriteProducts = filtered.filter(p => favorites.has(p.id));
        favoritesList.innerHTML = favoriteProducts.length ? 
            favoriteProducts.map(product => `
                <div class="product-card" data-id="${product.id}">
                    ${product.photo ? `<img src="${photoData || 'https://via.placeholder.com/300'}" alt="${product.name}" class="product-photo">` : '<div class="product-photo"></div>'}
                    <div class="product-info">
                        <h3 class="product-name">${escapeHtml(product.name)}</h3>
                        <p class="product-price">${formatPrice(product.price)} ₽</p>
                    </div>
                </div>
            `).join('') : '<p style="text-align: center; padding: 2rem;">📭 Избранное пока пусто</p>';
    }

    // Отрисовка админ-панели
    if (adminProductsList) {
        adminProductsList.innerHTML = filtered.map(product => `
            <tr>
                <td>${product.id}</td>
                <td>${escapeHtml(product.name)}</td>
                <td>${formatPrice(product.price)} ₽</td>
                <td class="actions">
                    <button class="action-btn btn-edit" onclick="editProduct(${product.id})">✏️</button>
                    <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">🗑️</button>
                </td>
            </tr>
        `).join('');
    }
}

// Добавление в корзину (имитация)
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (product) {
        showNotification(`🛒 ${product.name} добавлен в корзину!`);
        // Здесь можно добавить логику корзины
    }
}

// Переключение избранного
function toggleFavorite(id) {
    if (favorites.has(id)) {
        favorites.delete(id);
    } else {
        favorites.add(id);
    }
    renderProducts();
}

// Удаление товара
function deleteProduct(id) {
    if (confirm('Удалить этот товар?')) {
        products = products.filter(p => p.id !== id);
        saveProducts();
        showNotification('✅ Товар удалён');
    }
}

// Редактирование товара
function editProduct(id) {
    const product = products.find(p => p.id === id);
    if (product) {
        currentEditId = id;
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-name').value = product.name;
        document.getElementById('edit-category').value = product.category;
        document.getElementById('edit-price').value = product.price;
        document.getElementById('edit-description').value = product.description || '';
        
        switchAdminTab('edit');
    }
}

function cancelEdit() {
    currentEditId = null;
    editProductForm.reset();
}

// Сохранение изменений товара
editProductForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = parseInt(document.getElementById('edit-id').value);
    const productIndex = products.findIndex(p => p.id === id);
    
    if (productIndex !== -1) {
        products[productIndex].name = document.getElementById('edit-name').value;
        products[productIndex].category = document.getElementById('edit-category').value;
        products[productIndex].price = parseInt(document.getElementById('edit-price').value);
        products[productIndex].description = document.getElementById('edit-description').value;
        
        saveProducts();
        showNotification('✅ Изменения сохранены');
    }
});

// Добавление нового товара
addProductForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const newProduct = {
        id: Date.now(),
        name: document.getElementById('new-name').value,
        category: document.getElementById('new-category').value,
        price: parseInt(document.getElementById('new-price').value),
        description: document.getElementById('new-description').value,
        photo: null
    };
    
    products.push(newProduct);
    saveProducts();
    showNotification('✅ Товар добавлен');
    addProductForm.reset();
});

// Переключение вкладок (основные)
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        sections.forEach(s => s.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).classList.add('active');
    });
});

// Переключение вкладок (админ)
adminTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        adminTabs.forEach(t => t.classList.remove('active'));
        sections.forEach(s => s.classList.remove('active'));
        
        tab.classList.add('active');
        const section = document.getElementById(`admin-${tab.dataset.adminTab}`);
        if (section) section.classList.add('active');
    });
});

// Фильтр по категории
categoryFilter.addEventListener('change', renderProducts);

// Поиск
searchInput.addEventListener('input', renderProducts);

// Модальное окно фото
document.querySelector('.close').addEventListener('click', () => {
    photoModal.classList.remove('active');
});

photoModal.addEventListener('click', (e) => {
    if (e.target === photoModal) {
        photoModal.classList.remove('active');
    }
});

// Загрузка фото через Telegram API
document.getElementById('photo-upload').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Конвертируем в Base64 для отображения
    const reader = new FileReader();
    reader.onload = function(event) {
        const img = document.getElementById('photo-preview');
        img.src = event.target.result;
        img.style.display = 'block';
    };
    reader.readAsDataURL(file);

    // Отправка в Telegram (если открыто в TG)
    if (window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.web_app) {
        try {
            const botToken = 'YOUR_BOT_TOKEN'; // Замените на токен бота
            const chatId = await window.Telegram.WebApp.initDataUnsafe.web_app.initData.chat?.id;
            
            if (chatId && botToken) {
                const formData = new FormData();
                formData.append('photo', file);
                
                const response = await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
                    method: 'POST',
                    body: formData
                });
                
                if (response.ok) {
                    showNotification('✅ Фото загружено в Telegram!');
                } else {
                    showNotification('⚠️ Не удалось загрузить фото. Используйте локальное хранилище.');
                }
            }
        } catch (error) {
            console.error(error);
            showNotification('⚠️ Ошибка при отправке фото');
        }
    } else {
        showNotification('ℹ️ Фото сохранено локально. Для загрузки в Telegram нужен бот.');
    }

    photoModal.classList.remove('active');
});

// Переключение админ-табов
function switchAdminTab(tabName) {
    adminTabs.forEach(t => t.classList.remove('active'));
    document.querySelector(`[data-admin-tab="${tabName}"]`).classList.add('active');
    
    sections.forEach(s => s.classList.remove('active'));
    const section = document.getElementById(`admin-${tabName}`);
    if (section) section.classList.add('active');
}

// Утилиты
function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message) {
    // Telegram WebApp имеет встроенные уведомления
    if (window.Telegram.WebApp.HapticFeedback) {
        window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
    }
    
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Проверка админ-доступа (простая)
function isAdmin() {
    // В реальном приложении здесь будет проверка через Telegram Bot API
    return true; // Пока разрешаем всем для демо
}

// Добавляем класс admin-only к элементам, видимым только админу
document.querySelectorAll('.admin-only').forEach(el => {
    if (!isAdmin()) {
        el.style.display = 'none';
    }
});
