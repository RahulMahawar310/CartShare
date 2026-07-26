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
   room.js - room.html
   ========================================================== */

document.addEventListener('DOMContentLoaded', () => {

    const user = CS.requireAuth();
    if (!user) return;

    const els = {
        displayRoomName: document.getElementById('displayRoomName'),
        displayRoomCode: document.getElementById('displayRoomCode'),
        displayOwner: document.getElementById('displayOwner'),
        displayMembers: document.getElementById('displayMembers'),
        displayMaxMembers: document.getElementById('displayMaxMembers'),
        roomStatus: document.getElementById('roomStatus'),
        memberCount: document.getElementById('memberCount'),
        memberTable: document.getElementById('memberTable'),
        inviteCode: document.getElementById('inviteCode'),
        activityFeed: document.getElementById('activityFeed'),
        notificationArea: document.getElementById('notificationArea'),
        totalMembers: document.getElementById('totalMembers'),
        totalItems: document.getElementById('totalItems'),
        roomTotal: document.getElementById('roomTotal'),
        totalActivity: document.getElementById('totalActivity'),
        deleteRoomBtn: document.getElementById('deleteRoomBtn'),
        leaveRoomBtn: document.getElementById('leaveRoomBtn')
    };

    /* ---------- Render ---------- */

    function render() {
        const room = CS.getCurrentRoom();

        if (!room) {
            els.displayRoomName.textContent = '-';
            els.displayRoomCode.textContent = '-';
            els.displayOwner.textContent = '-';
            els.displayMembers.textContent = '0';
            els.displayMaxMembers.textContent = '0';
            els.roomStatus.textContent = 'No Room';
            els.roomStatus.className = 'badge bg-secondary';
            els.memberCount.textContent = '0 Members';
            els.memberTable.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No Members Joined</td></tr>';
            els.inviteCode.value = '';
            els.activityFeed.innerHTML = '<li class="list-group-item">No Activity Available</li>';
            els.notificationArea.innerHTML = `
                <div class="alert alert-warning mb-0">
                    Create a room or join one using a room code to get started.
                </div>`;
            els.totalMembers.textContent = '0';
            els.totalItems.textContent = '0';
            els.roomTotal.textContent = '0.00';
            els.totalActivity.textContent = '0';
            els.deleteRoomBtn.disabled = true;
            els.leaveRoomBtn.disabled = true;
            return;
        }

        const cart = CS.getCart(room.code);
        const totalCost = cart.reduce((sum, p) => sum + (Number(p.qty) * Number(p.price)), 0);
        const activity = CS.getActivity(room.code);

        els.displayRoomName.textContent = room.name;
        els.displayRoomCode.textContent = room.code;
        els.displayOwner.textContent = room.ownerName;
        els.displayMembers.textContent = room.members.length;
        els.displayMaxMembers.textContent = room.maxMembers;
        els.roomStatus.textContent = 'Active';
        els.roomStatus.className = 'badge bg-success';

        els.memberCount.textContent = `${room.members.length} Members`;
        els.memberTable.innerHTML = room.members.map((m, i) => `
            <tr>
                <td>${i + 1}</td>
                <td>${CS.escapeHtml(m.name)}</td>
                <td><span class="badge ${m.role === 'Owner' ? 'bg-warning text-dark' : 'bg-secondary'}">${m.role}</span></td>
                <td><span class="badge bg-success">Active</span></td>
            </tr>`).join('');

        els.inviteCode.value = room.code;

        els.activityFeed.innerHTML = activity.length
            ? activity.map(a => `
                <li class="list-group-item d-flex justify-content-between align-items-center">
                    <span>${CS.escapeHtml(a.text)}</span>
                    <small class="text-muted">${a.time}</small>
                </li>`).join('')
            : '<li class="list-group-item">No Activity Available</li>';

        els.notificationArea.innerHTML = `
            <div class="alert alert-info mb-0">
                You're in room "<strong>${CS.escapeHtml(room.name)}</strong>" with ${room.members.length} member(s).
            </div>`;

        els.totalMembers.textContent = room.members.length;
        els.totalItems.textContent = cart.length;
        els.roomTotal.textContent = CS.fmt(totalCost);
        els.totalActivity.textContent = activity.length;

        els.leaveRoomBtn.disabled = false;
        els.deleteRoomBtn.disabled = room.owner !== user.mobile;
    }

    /* ---------- Create room ---------- */

    document.getElementById('createRoomBtn').addEventListener('click', () => {
        if (user.roomCode) {
            alert('You are already in a room. Leave it first to create a new one.');
            return;
        }

        const roomName = document.getElementById('roomName').value.trim();
        const maxMembers = Number(document.getElementById('maxMembers').value);

        if (!roomName) {
            alert('Please enter a room name.');
            return;
        }

        CS.loading(true);

        setTimeout(() => {
            const code = CS.genRoomCode();
            const room = {
                code,
                name: roomName,
                maxMembers,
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

    /* ---------- Join room ---------- */

    document.getElementById('joinRoomBtn').addEventListener('click', () => {
        if (user.roomCode) {
            alert('You are already in a room. Leave it first to join another.');
            return;
        }

        const code = document.getElementById('joinRoomCode').value.trim().toUpperCase();
        const nickname = document.getElementById('nickname').value.trim() || user.fullName;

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
            room.members.push({ mobile: user.mobile, name: nickname, role: 'Member' });
            CS.saveRoom(room);
            CS.updateUser(user.mobile, { roomCode: code });
            CS.addActivity(code, `${nickname} joined the room`);

            CS.loading(false);
            CS.toast(`Joined room "${room.name}"!`);
            window.location.reload();
        }, 500);
    });

    /* ---------- Invite ---------- */

    document.getElementById('copyRoomBtn').addEventListener('click', () => {
        const room = CS.getCurrentRoom();
        if (!room) {
            alert('You are not in a room.');
            return;
        }
        navigator.clipboard.writeText(room.code)
            .then(() => CS.toast('Room code copied to clipboard!'))
            .catch(() => alert('Could not copy the code. Please copy it manually.'));
    });

    document.getElementById('shareRoomBtn').addEventListener('click', () => {
        const room = CS.getCurrentRoom();
        if (!room) {
            alert('You are not in a room.');
            return;
        }
        const text = `Join my CartShare room "${room.name}" using code: ${room.code}`;

        if (navigator.share) {
            navigator.share({ title: 'CartShare', text }).catch(() => {});
        } else {
            navigator.clipboard.writeText(text)
                .then(() => CS.toast('Invite message copied to clipboard!'))
                .catch(() => alert(text));
        }
    });

    /* ---------- Settings ---------- */

    document.getElementById('refreshRoomBtn').addEventListener('click', () => {
        render();
        CS.toast('Room refreshed.');
    });

    document.getElementById('leaveRoomBtn').addEventListener('click', () => {
        const room = CS.getCurrentRoom();
        if (!room) return;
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

    document.getElementById('deleteRoomBtn').addEventListener('click', () => {
        const room = CS.getCurrentRoom();
        if (!room) return;
        if (room.owner !== user.mobile) {
            alert('Only the room owner can delete this room.');
            return;
        }
        if (!confirm(`Delete room "${room.name}"? This removes it for every member.`)) return;

        const memberMobiles = room.members.map(m => m.mobile);
        memberMobiles.forEach(mobile => CS.updateUser(mobile, { roomCode: null }));
        CS.deleteRoom(room.code);

        CS.toast('Room deleted.');
        window.location.reload();
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
        CS.clearSession();
        window.location.href = 'login.html';
    });

    render();

});