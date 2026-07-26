/* ==========================================================
   receipt.js - drives receipt.html
   Read-only order summary + Print + Proceed to Checkout.
   Relies on the shared CS data layer defined in cart.js
   (loaded before this file), so cart.js must be included
   on the page first.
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

    const els = {
        roomBadge: document.getElementById('roomBadge'),
        receiptDate: document.getElementById('receiptDate'),
        receiptRoomCode: document.getElementById('receiptRoomCode'),
        receiptUser: document.getElementById('receiptUser'),
        receiptTableBody: document.getElementById('receiptTableBody'),
        deliveryProgress: document.getElementById('deliveryProgress'),
        summaryProducts: document.getElementById('summaryProducts'),
        summaryQuantity: document.getElementById('summaryQuantity'),
        summarySubtotal: document.getElementById('summarySubtotal'),
        deliveryCharge: document.getElementById('deliveryCharge'),
        finalTotal: document.getElementById('finalTotal'),
        orderStatusArea: document.getElementById('orderStatusArea'),
        activityList: document.getElementById('activityList'),
        notificationArea: document.getElementById('notificationArea'),
        printReceiptBtn: document.getElementById('printReceiptBtn'),
        checkoutBtn: document.getElementById('checkoutBtn')
    };

    const ORDER_KEY_PREFIX = 'cs_order_placed_'; // + room.code -> ISO timestamp string, once checked out

    function isOrderPlaced() {
        return !!localStorage.getItem(ORDER_KEY_PREFIX + room.code);
    }

    function markOrderPlaced() {
        localStorage.setItem(ORDER_KEY_PREFIX + room.code, new Date().toISOString());
    }

    function render() {
        room = CS.findRoom(room.code);
        const cart = CS.getCart(room.code);

        els.roomBadge.textContent = `Room: ${room.code}`;
        els.receiptRoomCode.textContent = room.code;
        els.receiptUser.textContent = user.fullName;
        els.receiptDate.textContent = new Date().toLocaleString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });

        if (cart.length === 0) {
            els.receiptTableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted py-4">No products in cart.</td></tr>`;
        } else {
            els.receiptTableBody.innerHTML = cart.map((p, i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td>${CS.escapeHtml(p.name)}</td>
                    <td>${CS.escapeHtml(p.category)}</td>
                    <td>₹${CS.fmt(p.price)}</td>
                    <td>${p.qty}</td>
                    <td>₹${CS.fmt(p.qty * p.price)}</td>
                    <td>${CS.escapeHtml(p.addedBy)}</td>
                </tr>`).join('');
        }

        const totalQty = cart.reduce((sum, p) => sum + Number(p.qty), 0);
        const subtotal = cart.reduce((sum, p) => sum + (Number(p.qty) * Number(p.price)), 0);
        const freeDelivery = subtotal >= CS.FREE_DELIVERY_LIMIT;
        const deliveryFee = freeDelivery ? 0 : CS.DELIVERY_CHARGE;

        const pct = Math.min(100, Math.round((subtotal / CS.FREE_DELIVERY_LIMIT) * 100));
        els.deliveryProgress.style.width = pct + '%';
        els.deliveryProgress.textContent = pct + '%';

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

        // Empty cart -> block checkout
        els.checkoutBtn.disabled = cart.length === 0;

        // Already checked out on a previous visit -> lock the button
        if (isOrderPlaced()) {
            els.checkoutBtn.disabled = true;
            els.checkoutBtn.innerHTML = `<i class="bi bi-check-circle-fill"></i> Order Placed`;
            els.orderStatusArea.innerHTML = `<div class="alert alert-success mb-0"><i class="bi bi-check-circle-fill"></i> This order has already been placed for room ${room.code}.</div>`;
        } else {
            els.orderStatusArea.innerHTML = '';
        }
    }

    /* ---------- Print ---------- */

    els.printReceiptBtn.addEventListener('click', () => {
        window.print();
    });

    /* ---------- Checkout ---------- */

    els.checkoutBtn.addEventListener('click', () => {
        const cart = CS.getCart(room.code);

        if (cart.length === 0) {
            alert('Your cart is empty. Add items before checking out.');
            return;
        }

        if (isOrderPlaced()) {
            return; // already placed, button is disabled anyway
        }

        if (!confirm('Confirm and place this order?')) return;

        markOrderPlaced();
        CS.addActivity(room.code, `${user.fullName} placed the order`);
        CS.toast('Order placed successfully!');
        render();
    });

    document.getElementById('logoutBtn').addEventListener('click', () => {
        CS.clearSession();
        window.location.href = 'login.html';
    });

    render();

});