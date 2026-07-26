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
   dashboard.js - dashboard.html
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {

    const user = CS.requireAuth();
    if (!user) return;

    const els = {
        username: document.getElementById('username'),
        memberCount: document.getElementById('memberCount'),
        itemCount: document.getElementById('itemCount'),
        totalPrice: document.getElementById('totalPrice'),
        roomCode: document.getElementById('roomCode'),
        currentRoomCode: document.getElementById('currentRoomCode'),
        createdBy: document.getElementById('createdBy'),
        totalMembers: document.getElementById('totalMembers'),
        roomStatus: document.getElementById('roomStatus'),
        cartTable: document.getElementById('cartTable'),
        activityList: document.getElementById('activityList'),
        deliveryProgress: document.getElementById('deliveryProgress'),
        currentTotal: document.getElementById('currentTotal'),
        notificationArea: document.getElementById('notificationArea'),
        memberContainer: document.getElementById('memberContainer'),
        summaryProducts: document.getElementById('summaryProducts'),
        summaryQuantity: document.getElementById('summaryQuantity'),
        summaryCost: document.getElementById('summaryCost'),
        roomCodeText: document.getElementById('roomCodeText'),
        createdByText: document.getElementById('createdByText'),
        memberCountText: document.getElementById('memberCountText')
    };

    /* ---------- Render ---------- */

    function render() {
        els.username.textContent = user.fullName.split(' ')[0];

        const room = CS.getCurrentRoom();

        if (!room) {
            els.memberCount.textContent = '0';
            els.itemCount.textContent = '0';
            els.totalPrice.textContent = '0';
            els.roomCode.textContent = 'Not Joined';
            els.currentRoomCode.textContent = '-';
            els.createdBy.textContent = '-';
            els.totalMembers.textContent = '0';
            els.roomStatus.textContent = 'Offline';
            els.roomStatus.className = 'badge bg-danger';
            els.cartTable.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No Products Added</td></tr>';
            els.activityList.innerHTML = '<li class="list-group-item">No Activity Yet</li>';
            els.deliveryProgress.style.width = '0%';
            els.deliveryProgress.textContent = '0%';
            els.currentTotal.textContent = '0.00';
            els.memberContainer.innerHTML = `
                <div class="col-md-3 mb-3">
                    <div class="card text-center">
                        <div class="card-body">
                            <i class="bi bi-person-circle display-4 text-primary"></i>
                            <h6 class="mt-3">No Members</h6>
                        </div>
                    </div>
                </div>`;
            els.summaryProducts.textContent = '0';
            els.summaryQuantity.textContent = '0';
            els.summaryCost.textContent = '0.00';
            els.roomCodeText.textContent = '--';
            els.createdByText.textContent = '--';
            els.memberCountText.textContent = '0';
            els.notificationArea.innerHTML = `
                <div class="alert alert-warning mb-0">
                    You are not part of a room yet. Create or join one to start shopping together.
                </div>`;
            return;
        }

        const cart = CS.getCart(room.code);
        const totalItems = cart.reduce((sum, p) => sum + Number(p.qty), 0);
        const totalCost = cart.reduce((sum, p) => sum + (Number(p.qty) * Number(p.price)), 0);
        const activity = CS.getActivity(room.code);

        els.memberCount.textContent = room.members.length;
        els.itemCount.textContent = cart.length;
        els.totalPrice.textContent = CS.fmt(totalCost);
        els.roomCode.textContent = room.code;

        els.currentRoomCode.textContent = room.code;
        els.createdBy.textContent = room.ownerName;
        els.totalMembers.textContent = room.members.length;
        els.roomStatus.textContent = 'Online';
        els.roomStatus.className = 'badge bg-success';

        if (cart.length === 0) {
            els.cartTable.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No Products Added</td></tr>';
        } else {
            els.cartTable.innerHTML = cart.slice(0, 5).map((p, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td>${CS.escapeHtml(p.name)}</td>
                    <td>${CS.escapeHtml(p.category)}</td>
                    <td>${p.qty}</td>
                    <td>₹${CS.fmt(p.price)}</td>
                    <td>₹${CS.fmt(p.qty * p.price)}</td>
                </tr>`).join('');
        }

        els.activityList.innerHTML = activity.length
            ? activity.slice(0, 6).map(a => `
                <li class="list-group-item d-flex justify-content-between align-items-center">
                    <span>${CS.escapeHtml(a.text)}</span>
                    <small class="text-muted">${a.time}</small>
                </li>`).join('')
            : '<li class="list-group-item">No Activity Yet</li>';

        const pct = Math.min(100, Math.round((totalCost / CS.FREE_DELIVERY_LIMIT) * 100));
        els.deliveryProgress.style.width = pct + '%';
        els.deliveryProgress.textContent = pct + '%';
        els.currentTotal.textContent = CS.fmt(totalCost);

        els.memberContainer.innerHTML = room.members.map(m => `
            <div class="col-md-3 mb-3">
                <div class="card text-center">
                    <div class="card-body">
                        <i class="bi bi-person-circle display-4 text-primary"></i>
                        <h6 class="mt-3">${CS.escapeHtml(m.name)}</h6>
                        <span class="badge ${m.role === 'Owner' ? 'bg-warning text-dark' : 'bg-secondary'}">${m.role}</span>
                    </div>
                </div>
            </div>`).join('');

        els.summaryProducts.textContent = cart.length;
        els.summaryQuantity.textContent = totalItems;
        els.summaryCost.textContent = CS.fmt(totalCost);

        els.roomCodeText.textContent = room.code;
        els.createdByText.textContent = room.ownerName;
        els.memberCountText.textContent = room.members.length;

        if (totalCost >= CS.FREE_DELIVERY_LIMIT) {
            els.notificationArea.innerHTML = `<div class="alert alert-success mb-0">You've unlocked free delivery! 🎉</div>`;
        } else {
            const remaining = CS.fmt(CS.FREE_DELIVERY_LIMIT - totalCost);
            els.notificationArea.innerHTML = `<div class="alert alert-info mb-0">Spend ₹${remaining} more to unlock free delivery.</div>`;
        }
    }

    /* ---------- Actions ---------- */

    document.getElementById('logoutBtn').addEventListener('click', () => {
        CS.clearSession();
        window.location.href = 'login.html';
    });

    document.getElementById('createRoomBtn').addEventListener('click', () => {
        if (user.roomCode) {
            alert('You are already in a room. Leave your current room first.');
            return;
        }

        const roomName = window.prompt('Name your new room:', `${user.fullName.split(' ')[0]}'s Room`);
        if (!roomName) return;

        CS.loading(true);

        setTimeout(() => {
            const code = CS.genRoomCode();
            const room = {
                code,
                name: roomName,
                maxMembers: 5,
                owner: user.mobile,
                ownerName: user.fullName,
                members: [{ mobile: user.mobile, name: user.fullName, role: 'Owner' }],
                createdAt: new Date().toISOString()
            };

            CS.saveRoom(room);
            CS.updateUser(user.mobile, { roomCode: code });
            CS.addActivity(code, `${user.fullName} created the room "${roomName}"`);

            CS.loading(false);
            CS.toast(`Room "${roomName}" created! Code: ${code}`);
            window.location.reload();
        }, 500);
    });

    document.getElementById('joinRoomBtn').addEventListener('click', () => {
        if (user.roomCode) {
            alert('You are already in a room. Leave your current room first.');
            return;
        }

        const code = document.getElementById('joinRoomCode').value.trim().toUpperCase();
        if (!code) {
            alert('Please enter a room code.');
            return;
        }

        const room = CS.findRoom(code);
        if (!room) {
            alert('No room found with that code.');
            return;
        }
        if (room.members.length >= room.maxMembers) {
            alert('This room is full.');
            return;
        }

        CS.loading(true);

        setTimeout(() => {
            room.members.push({ mobile: user.mobile, name: user.fullName, role: 'Member' });
            CS.saveRoom(room);
            CS.updateUser(user.mobile, { roomCode: code });
            CS.addActivity(code, `${user.fullName} joined the room`);

            CS.loading(false);
            CS.toast(`Joined room "${room.name}"!`);
            window.location.reload();
        }, 500);
    });

    document.getElementById('refreshBtn').addEventListener('click', () => {
        render();
        CS.toast('Dashboard refreshed.');
    });

    document.getElementById('leaveRoomBtn').addEventListener('click', () => {
        const room = CS.getCurrentRoom();
        if (!room) {
            alert('You are not in a room.');
            return;
        }
        if (!confirm('Leave this room?')) return;

        room.members = room.members.filter(m => m.mobile !== user.mobile);

        if (room.members.length === 0) {
            CS.deleteRoom(room.code);
        } else {
            if (room.owner === user.mobile) {
                room.owner = room.members[0].mobile;
                room.ownerName = room.members[0].name;
                room.members[0].role = 'Owner';
            }
            CS.saveRoom(room);
            CS.addActivity(room.code, `${user.fullName} left the room`);
        }

        CS.updateUser(user.mobile, { roomCode: null });
        CS.toast('You left the room.');
        window.location.reload();
    });

    render();

});