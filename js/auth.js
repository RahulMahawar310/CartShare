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
   auth.js - login.html & register.html
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // If someone is already logged in, no need to see these pages.
    if (CS.getCurrentUser()) {
        window.location.href = 'dashboard.html';
        return;
    }

    /* ---------- Show / hide password ---------- */

    const wirePasswordToggle = (btnId, inputId) => {
        const btn = document.getElementById(btnId);
        const input = document.getElementById(inputId);
        if (!btn || !input) return;
        btn.addEventListener('click', () => {
            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            btn.querySelector('i').className = isHidden ? 'bi bi-eye-slash' : 'bi bi-eye';
        });
    };

    wirePasswordToggle('togglePassword', 'password');
    wirePasswordToggle('toggleConfirmPassword', 'confirmPassword');

    /* ---------- Register ---------- */

    const registerForm = document.getElementById('registerForm');

    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const fullName = document.getElementById('fullName').value.trim();
            const mobile = document.getElementById('mobile').value.trim();
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const terms = document.getElementById('terms').checked;

            if (!/^\d{10}$/.test(mobile)) {
                alert('Please enter a valid 10-digit mobile number.');
                return;
            }
            if (password.length < 6) {
                alert('Password must be at least 6 characters long.');
                return;
            }
            if (password !== confirmPassword) {
                alert('Passwords do not match.');
                return;
            }
            if (!terms) {
                alert('You must agree to the Terms & Conditions.');
                return;
            }
            if (CS.findUserByMobile(mobile)) {
                alert('An account with this mobile number already exists. Please login instead.');
                return;
            }

            CS.loading(true);

            setTimeout(() => {
                const users = CS.getUsers();
                users.push({ fullName, mobile, email, password, roomCode: null });
                CS.saveUsers(users);
                CS.setSession(mobile);

                CS.loading(false);
                window.location.href = 'dashboard.html';
            }, 500);
        });
    }

    /* ---------- Login ---------- */

    const loginForm = document.getElementById('loginForm');

    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const mobile = document.getElementById('mobile').value.trim();
            const password = document.getElementById('password').value;

            const user = CS.findUserByMobile(mobile);

            if (!user || user.password !== password) {
                alert('Invalid mobile number or password.');
                return;
            }

            CS.loading(true);

            setTimeout(() => {
                CS.setSession(user.mobile);
                CS.loading(false);
                window.location.href = 'dashboard.html';
            }, 500);
        });
    }

});