/* ==========================================================
   CS - shared local data layer for CartShare (demo/offline)
   Everything is stored in the browser's localStorage so the
   whole app works without a real backend.
   ========================================================== */

const CS = {

    KEYS: {
        USERS: 'cs_users',
        SESSION: 'cs_session',
        ROOMS: 'cs_rooms'
    },

    FREE_DELIVERY_LIMIT: 75,
    DELIVERY_CHARGE: 5,

    /* ---------- Users ---------- */

    getUsers() {
        return JSON.parse(localStorage.getItem(this.KEYS.USERS) || '[]');
    },

    saveUsers(users) {
        localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
    },

    findUserByMobile(mobile) {
        return this.getUsers().find(u => u.mobile === mobile) || null;
    },

    updateUser(mobile, changes) {
        const users = this.getUsers();
        const idx = users.findIndex(u => u.mobile === mobile);
        if (idx > -1) {
            users[idx] = { ...users[idx], ...changes };
            this.saveUsers(users);
        }
    },

    /* ---------- Session ---------- */

    getSessionMobile() {
        return localStorage.getItem(this.KEYS.SESSION);
    },

    setSession(mobile) {
        localStorage.setItem(this.KEYS.SESSION, mobile);
    },

    clearSession() {
        localStorage.removeItem(this.KEYS.SESSION);
    },

    getCurrentUser() {
        const mobile = this.getSessionMobile();
        return mobile ? this.findUserByMobile(mobile) : null;
    },

    requireAuth() {
        const user = this.getCurrentUser();
        if (!user) {
            window.location.href = 'login.html';
            return null;
        }
        return user;
    },

    /* ---------- Rooms ---------- */

    getRooms() {
        return JSON.parse(localStorage.getItem(this.KEYS.ROOMS) || '[]');
    },

    saveRooms(rooms) {
        localStorage.setItem(this.KEYS.ROOMS, JSON.stringify(rooms));
    },

    findRoom(code) {
        return this.getRooms().find(r => r.code === code) || null;
    },

    saveRoom(room) {
        const rooms = this.getRooms();
        const idx = rooms.findIndex(r => r.code === room.code);
        if (idx > -1) rooms[idx] = room; else rooms.push(room);
        this.saveRooms(rooms);
    },

    deleteRoom(code) {
        this.saveRooms(this.getRooms().filter(r => r.code !== code));
        localStorage.removeItem('cs_cart_' + code);
        localStorage.removeItem('cs_activity_' + code);
    },

    getCurrentRoom() {
        const user = this.getCurrentUser();
        if (!user || !user.roomCode) return null;
        return this.findRoom(user.roomCode);
    },

    genRoomCode() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
        return this.findRoom(code) ? this.genRoomCode() : code;
    },

    /* ---------- Cart ---------- */

    getCart(code) {
        return JSON.parse(localStorage.getItem('cs_cart_' + code) || '[]');
    },

    saveCart(code, items) {
        localStorage.setItem('cs_cart_' + code, JSON.stringify(items));
    },

    /* ---------- Activity log ---------- */

    getActivity(code) {
        return JSON.parse(localStorage.getItem('cs_activity_' + code) || '[]');
    },

    addActivity(code, text) {
        const list = this.getActivity(code);
        list.unshift({
            text,
            time: new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
        });
        localStorage.setItem('cs_activity_' + code, JSON.stringify(list.slice(0, 30)));
    },

    /* ---------- UI helpers ---------- */

    fmt(n) {
        return Number(n || 0).toFixed(2);
    },

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str == null ? '' : String(str);
        return div.innerHTML;
    },

    toast(message) {
        const el = document.getElementById('liveToast');
        const body = document.getElementById('toastMessage');
        if (!el || !body) return;
        body.textContent = message;
        new bootstrap.Toast(el).show();
    },

    loading(show) {
        const el = document.getElementById('loadingModal');
        if (!el) return;
        const modal = bootstrap.Modal.getOrCreateInstance(el);
        if (show) modal.show(); else modal.hide();
    }

};

/* ==========================================================
   cart.js - cart.html (and receipt.html, which shares the
   same markup, ids and css/cart.css + js/cart.js include)
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {

    const user = CS.requireAuth();
    if (!user) return;

    let room = CS.getCurrentRoom();

    if (!room) {
        alert('Join or create a room first.');
        window.location.href = 'room.html';
        return;
    }

    let pendingDeleteIndex = null;

    const els = {
        productForm: document.getElementById('productForm'),
        productName: document.getElementById('productName'),
        category: document.getElementById('category'),
        quantity: document.getElementById('quantity'),
        price: document.getElementById('price'),
        searchProduct: document.getElementById('searchProduct'),
        filterCategory: document.getElementById('filterCategory'),
        clearFilterBtn: document.getElementById('clearFilterBtn'),
        cartItemCount: document.getElementById('cartItemCount'),
        cartTableBody: document.getElementById('cartTableBody'),
        totalProducts: document.getElementById('totalProducts'),
        totalQuantity: document.getElementById('totalQuantity'),
        grandTotal: document.getElementById('grandTotal'),
        deliveryStatus: document.getElementById('deliveryStatus'),
        deliveryProgress: document.getElementById('deliveryProgress'),
        currentAmount: document.getElementById('currentAmount'),
        summaryProducts: document.getElementById('summaryProducts'),
        summaryQuantity: document.getElementById('summaryQuantity'),
        summarySubtotal: document.getElementById('summarySubtotal'),
        deliveryCharge: document.getElementById('deliveryCharge'),
        finalTotal: document.getElementById('finalTotal'),
        activityList: document.getElementById('activityList'),
        notificationArea: document.getElementById('notificationArea')
    };

    /* ---------- Render ---------- */

    function render() {
        room = CS.findRoom(room.code);
        const cart = CS.getCart(room.code);

        const search = els.searchProduct.value.trim().toLowerCase();
        const filterCat = els.filterCategory.value;

        const filtered = cart.filter(p => {
            const matchesSearch = !search || p.name.toLowerCase().includes(search);
            const matchesCat = filterCat === 'All' || p.category === filterCat;
            return matchesSearch && matchesCat;
        });

        els.cartItemCount.textContent = `${cart.length} Item${cart.length === 1 ? '' : 's'}`;

        if (filtered.length === 0) {
            els.cartTableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No products available.</td></tr>`;
        } else {
            els.cartTableBody.innerHTML = filtered.map(p => {
                const realIndex = cart.indexOf(p);
                return `
                <tr>
                    <td>${realIndex + 1}</td>
                    <td>${CS.escapeHtml(p.name)}</td>
                    <td>${CS.escapeHtml(p.category)}</td>
                    <td>₹${CS.fmt(p.price)}</td>
                    <td>${p.qty}</td>
                    <td>₹${CS.fmt(p.qty * p.price)}</td>
                    <td>${CS.escapeHtml(p.addedBy)}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary edit-btn" data-index="${realIndex}">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger delete-btn" data-index="${realIndex}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>`;
            }).join('');
        }

        const totalQty = cart.reduce((sum, p) => sum + Number(p.qty), 0);
        const subtotal = cart.reduce((sum, p) => sum + (Number(p.qty) * Number(p.price)), 0);
        const freeDelivery = subtotal >= CS.FREE_DELIVERY_LIMIT;
        const deliveryFee = freeDelivery ? 0 : CS.DELIVERY_CHARGE;

        els.totalProducts.textContent = cart.length;
        els.totalQuantity.textContent = totalQty;
        els.grandTotal.textContent = CS.fmt(subtotal);
        els.deliveryStatus.textContent = freeDelivery ? 'Yes' : 'No';

        const pct = Math.min(100, Math.round((subtotal / CS.FREE_DELIVERY_LIMIT) * 100));
        els.deliveryProgress.style.width = pct + '%';
        els.deliveryProgress.textContent = pct + '%';
        els.currentAmount.textContent = CS.fmt(subtotal);

        els.summaryProducts.textContent = cart.length;
        els.summaryQuantity.textContent = totalQty;
        els.summarySubtotal.textContent = CS.fmt(subtotal);
        els.deliveryCharge.textContent = freeDelivery ? 'Free' : `₹${CS.fmt(CS.DELIVERY_CHARGE)}`;
        els.finalTotal.textContent = CS.fmt(subtotal + deliveryFee);

        const activity = CS.getActivity(room.code);
        els.activityList.innerHTML = activity.length
            ? activity.slice(0, 8).map(a => `
                <li class="list-group-item d-flex justify-content-between align-items-center">
                    <span>${CS.escapeHtml(a.text)}</span>
                    <small class="text-muted">${a.time}</small>
                </li>`).join('')
            : '<li class="list-group-item">No recent activity.</li>';

        if (freeDelivery) {
            els.notificationArea.innerHTML = `<div class="alert alert-success mb-0">Free delivery unlocked! 🎉</div>`;
        } else {
            els.notificationArea.innerHTML = `<div class="alert alert-info mb-0">Add ₹${CS.fmt(CS.FREE_DELIVERY_LIMIT - subtotal)} more for free delivery.</div>`;
        }
    }

    /* ---------- Add product ---------- */

    els.productForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const name = els.productName.value.trim();
        const category = els.category.value;
        const qty = Number(els.quantity.value) || 1;
        const price = Number(els.price.value) || 0;

        if (!name) {
            alert('Please enter a product name.');
            return;
        }
        if (price <= 0) {
            alert('Please enter a valid price.');
            return;
        }

        const cart = CS.getCart(room.code);
        cart.push({ name, category, qty, price, addedBy: user.fullName });
        CS.saveCart(room.code, cart);
        CS.addActivity(room.code, `${user.fullName} added "${name}"`);

        els.productForm.reset();
        els.quantity.value = 1;
        CS.toast(`"${name}" added to cart.`);
        render();
    });

    /* ---------- Search / filter ---------- */

    els.searchProduct.addEventListener('input', render);
    els.filterCategory.addEventListener('change', render);

    els.clearFilterBtn.addEventListener('click', () => {
        els.searchProduct.value = '';
        els.filterCategory.value = 'All';
        render();
    });

    /* ---------- Edit / delete (event delegation) ---------- */

    const editModalEl = document.getElementById('editProductModal');
    const editModal = new bootstrap.Modal(editModalEl);
    const deleteModalEl = document.getElementById('deleteModal');
    const deleteModal = new bootstrap.Modal(deleteModalEl);

    els.cartTableBody.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.edit-btn');
        const deleteBtn = e.target.closest('.delete-btn');

        if (editBtn) {
            const index = Number(editBtn.dataset.index);
            const cart = CS.getCart(room.code);
            const product = cart[index];
            if (!product) return;

            document.getElementById('editIndex').value = index;
            document.getElementById('editProductName').value = product.name;
            document.getElementById('editCategory').value = product.category;
            document.getElementById('editQuantity').value = product.qty;
            document.getElementById('editPrice').value = product.price;

            editModal.show();
        }

        if (deleteBtn) {
            pendingDeleteIndex = Number(deleteBtn.dataset.index);
            deleteModal.show();
        }
    });

    document.getElementById('saveProductBtn').addEventListener('click', () => {
        const index = Number(document.getElementById('editIndex').value);
        const cart = CS.getCart(room.code);
        if (!cart[index]) return;

        const name = document.getElementById('editProductName').value.trim();
        if (!name) {
            alert('Please enter a product name.');
            return;
        }

        cart[index] = {
            ...cart[index],
            name,
            category: document.getElementById('editCategory').value,
            qty: Number(document.getElementById('editQuantity').value) || 1,
            price: Number(document.getElementById('editPrice').value) || 0
        };

        CS.saveCart(room.code, cart);
        CS.addActivity(room.code, `${user.fullName} updated "${name}"`);

        editModal.hide();
        CS.toast('Product updated.');
        render();
    });

    document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
        if (pendingDeleteIndex === null) return;

        const cart = CS.getCart(room.code);
        const removed = cart[pendingDeleteIndex];
        if (!removed) return;

        cart.splice(pendingDeleteIndex, 1);
        CS.saveCart(room.code, cart);
        CS.addActivity(room.code, `${user.fullName} removed "${removed.name}"`);

        pendingDeleteIndex = null;
        deleteModal.hide();
        CS.toast('Product removed.');
        render();
    });

    /* ---------- Quick actions ---------- */

    document.getElementById('addSampleBtn').addEventListener('click', () => {
        const samples = [
            { name: 'Milk (2L)', category: 'Dairy', qty: 2, price: 2.5 },
            { name: 'Bananas', category: 'Fruits', qty: 1, price: 1.2 },
            { name: 'Bread', category: 'Groceries', qty: 1, price: 1.8 }
        ];

        const cart = CS.getCart(room.code);
        samples.forEach(s => cart.push({ ...s, addedBy: user.fullName }));
        CS.saveCart(room.code, cart);
        CS.addActivity(room.code, `${user.fullName} added sample items`);

        CS.toast('Sample items added.');
        render();
    });

    document.getElementById('clearCartBtn').addEventListener('click', () => {
        if (!confirm('Clear all items from the cart?')) return;

        CS.saveCart(room.code, []);
        CS.addActivity(room.code, `${user.fullName} cleared the cart`);

        CS.toast('Cart cleared.');
        render();
    });

    document.getElementById('refreshCartBtn').addEventListener('click', () => {
        render();
        CS.toast('Cart refreshed.');
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
        CS.clearSession();
        window.location.href = 'login.html';
    });

    render();

});