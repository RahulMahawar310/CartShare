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
   app.js - index.html (public landing page)
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {

    const user = CS.getCurrentUser();

    if (user) {
        const loginLink = document.querySelector('a.nav-link[href="login.html"]');
        const registerLink = document.querySelector('a.nav-link[href="register.html"]');

        if (loginLink) {
            loginLink.textContent = 'Dashboard';
            loginLink.href = 'dashboard.html';
        }
        if (registerLink) {
            registerLink.textContent = `Hi, ${user.fullName.split(' ')[0]}`;
            registerLink.href = 'dashboard.html';
        }

        document.querySelectorAll('a[href="register.html"]').forEach(a => {
            if (a.classList.contains('btn')) {
                a.href = 'dashboard.html';
                a.innerHTML = '<i class="bi bi-speedometer2"></i> Go to Dashboard';
            }
        });

        const loginBtn = document.querySelector('a.btn[href="login.html"]');
        if (loginBtn) {
            loginBtn.href = 'dashboard.html';
            loginBtn.innerHTML = '<i class="bi bi-speedometer2"></i> Dashboard';
        }
    }

});