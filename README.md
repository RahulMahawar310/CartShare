# 🛒 CartShare

**Shop Together. Save Together.**

CartShare is a real-time collaborative shopping cart web app that helps roommates, students, office teams, and travel groups manage a shared cart together — add products, track spending, hit free-delivery targets, and generate a final printable receipt.

🔗 **Live Demo:** [rahulmahawar310.github.io/CartShare](https://rahulmahawar310.github.io/CartShare/)
📦 **Repository:** [github.com/RahulMahawar310/CartShare](https://github.com/RahulMahawar310/CartShare)

---

## ✨ Key Features

- **Create Rooms** – Start a shared shopping session and invite others using a unique room code.
- **Shared Cart** – Every member in the room can add, update, or remove products instantly.
- **Activity Log** – Keep track of every action performed by room members in real time.
- **Delivery Progress** – Visual progress bar showing how close the cart is to the free-delivery threshold.
- **Printable Receipt** – Generate a clean, printable receipt once shopping is complete.
- **Responsive Design** – Works smoothly across desktop, tablet, and mobile devices.

---

## 🛠️ Tech Stack

- **HTML5** – Page structure
- **CSS3 / Bootstrap** – Styling and responsive layout
- **JavaScript (Vanilla JS)** – App logic and interactivity
- **LocalStorage** – Client-side data persistence and cross-tab synchronization

---

## 📁 Project Structure

```
CartShare/
│
├── index.html            # Landing page
├── login.html            # Login page
├── register.html         # Registration page
├── dashboard.html        # User dashboard
├── room.html             # Room creation / joining
├── cart.html             # Shared cart view
├── receipt.html          # Printable receipt
│
├── css/
│   ├── style.css         # Global styles
│   ├── home.css
│   ├── login.css
│   ├── register.css
│   ├── dashboard.css
│   ├── room.css
│   ├── cart.css
│   └── receipt.css
│
├── js/
│   ├── main.js            # Shared/global logic
│   ├── auth.js            # Login/register logic
│   ├── dashboard.js       # Dashboard logic
│   ├── room.js            # Room create/join logic
│   ├── cart.js            # Shared cart sync + activity log
│   └── receipt.js         # Receipt generation
│
├── assets/
│   └── images/            # Images and static assets
│
└── README.md
```

---

## 🚀 Getting Started

Since CartShare is a static front-end app, you can run it locally without any build tools.

1. **Clone the repository**
   ```bash
   git clone https://github.com/RahulMahawar310/CartShare.git
   cd CartShare
   ```

2. **Open it in your browser**
   - Simply open `index.html` in your browser, **or**
   - Serve it locally for the best experience (recommended, so localStorage and routing behave correctly):
     ```bash
     npx serve .
     ```
     or use the VS Code **Live Server** extension.

3. **Start using it**
   - Register / log in.
   - Create a room and share the room code with others.
   - Add items to the shared cart and watch updates sync in real time.
   - Generate a printable receipt once you're done shopping.

---

## 🖥️ How It Works

1. **Register / Login** (`register.html`, `login.html`) – Create an account or sign in.
2. **Dashboard** (`dashboard.html`) – Land on your dashboard to create a new room or join an existing one.
3. **Room** (`room.html`) – Create a room (generates a unique room code) or join one using a code shared by a friend.
4. **Shared Cart** (`cart.html`) – All room members share one cart — items added/edited/removed by anyone reflect for everyone (synced via localStorage across tabs), alongside a live **activity log** and **delivery progress** bar.
5. **Receipt** (`receipt.html`) – Once shopping is done, generate a clean, printable receipt for the group.

---

## 🛒 Shopping Workflow
 
1. Register / Login
2. Open Dashboard
3. Create or Join a Room
4. Invite Members (share room code)
5. Add Products
6. Update Cart (synced live across members via Local Storage)
7. Track Activity Log & Delivery Progress
8. Review Order Summary
9. Generate Receipt
10. Print Receipt
    
---

## 📸 Screenshots
 
<table>
  <tr>
    <td align="center"><b>Home</b><br><img src="assets/screen/Home.png" width="400"/></td>
    <td align="center"><b>Room Management</b><br><img src="assets/screen/Room.png" width="400"/></td>
  </tr>
  <tr>
    <td align="center"><b>Cart</b><br><img src="assets/screen/Cart.png" width="400"/></td>
    <td align="center"><b>Receipt</b><br><img src="assets/screen/Receipt.png" width="400"/></td>
  </tr>
</table>
---

## 📌Future Improvements

- Backend integration (Node.js/Express + database) for true real-time sync across devices instead of localStorage
- WebSocket-based live updates
- User authentication with persistent accounts
- Order history across sessions

---

## 👤 Author

**Rahul Mahawar**
GitHub: [@RahulMahawar310](https://github.com/RahulMahawar310)

---

## 📄 License

This project is open source and available for learning and personal use.
