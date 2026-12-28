# ✦ cartify® — Full-Stack E-Commerce Storefront

A modern, full-stack e-commerce web application built with **React + Vite**, **Node.js / Express**, **Neon PostgreSQL (pgvector)**, **Stripe**, and **Hugging Face** semantic search. Designed with a clean glacial sea-glass aesthetic, full light/dark mode support, responsive mobile/tablet/desktop layouts, and production-grade security.

**Live Demo:** [cartify-frontend-9viy.onrender.com](https://cartify-frontend-9viy.onrender.com)

---

## ✨ Key Features

- **Modern Sea-Glass UI & Dark Mode:** Cohesive light and dark themes with smooth CSS transitions, responsive layouts across desktop, tablet, and mobile.
- **Interactive Hero & Morphing Visuals:** Seamless dual-buffer 360° glass sculpture loop with hover-triggered category morph videos that automatically pause off-screen via `IntersectionObserver`.
- **Semantic Vector Search:** Natural-language product search powered by Hugging Face embeddings and PostgreSQL `pgvector` (with graceful fallback).
- **Smooth Animations & Skeletons:** Anime-style flying-heart and flying-bag animations with shockwaves and sparkles, in-cart quantity steppers directly on product cards, and layout-matched shimmering skeletons for instant perceived performance.
- **Secure Stripe Checkout:** Server-side price recalculation, atomic database transactions (`FOR UPDATE` row locking), Stripe `PaymentIntent` verification, and printable branded invoices.
- **User Account & Order History:** Per-user isolated cart/wishlist (`user.id`), saved shipping addresses, order cancellation with Stripe refunds within 24 hours, and verified-buyer product reviews.
- **Admin Dashboard:** Analytics overview, product CRUD (with non-blocking embedding updates), and user management protected by strict server-side authorization.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend (React + Vite on Render Static Site)"]
        UI["Pages & Components"]
        Ctx["Contexts: Auth / Cart / Wishlist / Theme"]
        LS["localStorage (minimal user, cart_id, wishlist_id, theme)"]
        SS["sessionStorage (catalog & orders cache)"]
    end

    subgraph Server ["Backend (Express API on Render Web Service)"]
        MW["Helmet · CORS · Rate Limit · Cookie Parser"]
        Auth["Auth & Admin Middleware (HttpOnly JWT)"]
        Ctrl["Controllers: Auth / Products / Orders"]
    end

    subgraph External ["Cloud Services"]
        DB[("Neon PostgreSQL + pgvector")]
        Stripe["Stripe Payments API"]
        HF["Hugging Face Embeddings API"]
    end

    UI <--> Ctx
    Ctx <--> LS
    Ctx <--> SS
    UI -- "Axios (withCredentials: true)" --> MW
    UI -. "Publishable Key Only" .-> Stripe
    MW --> Auth --> Ctrl
    Ctrl --> DB
    Ctrl --> Stripe
    Ctrl -. "Optional Semantic Search" .-> HF
```

---

## 🔐 Authentication Flow

Cartify uses **strictly `HttpOnly` JWT cookies** — zero auth tokens are stored in `localStorage` or sent via `Authorization: Bearer` headers.

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant BE as Express Backend
    participant DB as Neon PostgreSQL

    User->>FE: Enter email & password
    FE->>BE: POST /api/auth/login (withCredentials)
    BE->>DB: Query user & verify bcrypt hash
    DB-->>BE: User record
    BE-->>FE: Set-Cookie: token=<JWT>; HttpOnly; SameSite + JSON { user }
    FE->>FE: Cache { id, name, role } in localStorage

    Note over FE,BE: Subsequent Protected Requests
    FE->>BE: GET /api/orders/history (cookie sent automatically)
    BE->>BE: Verify JWT cookie & scope query by req.user.id
    BE-->>FE: 200 OK (User's own data only)
```

---

## 💳 Checkout & Payment Verification Flow

Totals are **never trusted from the client** — prices and stock are validated and recalculated strictly on the server inside an atomic database transaction.

```mermaid
sequenceDiagram
    actor User
    participant FE as Checkout.jsx
    participant BE as Order Controller
    participant S as Stripe API
    participant DB as Neon PostgreSQL

    User->>FE: Click Place Order
    FE->>BE: POST /api/orders/create-payment-intent { productId, quantity }[]
    BE->>DB: Fetch real prices & inventory
    BE->>S: Create PaymentIntent (server total in paise)
    S-->>BE: client_secret
    BE-->>FE: { clientSecret, totalAmount }

    FE->>S: Confirm Card Payment (Stripe Elements)
    S-->>FE: paymentIntent (succeeded)

    FE->>BE: POST /api/orders/finalize { cartItems, stripePaymentId }
    BE->>S: Retrieve PaymentIntent & verify status === 'succeeded'
    BE->>DB: BEGIN -> Lock rows -> Verify amount -> Deduct stock -> Insert order -> COMMIT
    BE-->>FE: 201 Created { orderId }
    FE->>FE: Clear cart & invalidate session product cache
```

---

## 🗄️ Database Schema

| Table | Key Columns | Purpose |
|---|---|---|
| `users` | `id`, `name`, `email`, `password_hash`, `address`, `phone`, `created_at` | User accounts & bcrypt-hashed credentials |
| `products` | `id`, `title`, `description`, `category`, `price`, `inventory`, `image_url`, `embedding` | Store catalog & `pgvector` embeddings |
| `orders` | `id`, `user_id`, `total_amount`, `stripe_payment_id`, `status`, `created_at` | Completed/cancelled orders |
| `order_items` | `id`, `order_id`, `product_id`, `quantity`, `price_at_purchase` | Line items per order |
| `reviews` | `id`, `product_id`, `user_id`, `rating`, `comment`, `created_at` | Verified-buyer product ratings (1–5) |

---

## 🛡️ Security Highlights

- **HttpOnly Cookie Auth:** `sameSite: 'lax'` in development, `sameSite: 'none'; secure: true` in production, matching options on logout.
- **Password Hashing:** `bcryptjs` with salt rounds `10`. `password_hash` is never returned in any API response.
- **Server-Side Authorization & IDOR Prevention:** Admin routes verify JWT + DB record against `ADMIN_EMAIL`. Order history and cancellations enforce `WHERE user_id = req.user.id`.
- **SQL Injection Protection:** Parameterized queries (`$1, $2, ...`) everywhere.
- **Hardened Express Stack:** `helmet`, strict CORS origin allowlist (`credentials: true`), `express-rate-limit` on auth/payment/search routes, input validation, and a production global error handler.
- **Zero Secrets in Git:** `.gitignore` excludes all `.env` files and `node_modules/`. Only placeholder `.env.example` templates are committed.

---

## 📂 Project Structure

```text
Cartify/
├── backend/
│   ├── config/db.js              # Neon PostgreSQL pool
│   ├── controllers/              # auth, product, order logic
│   ├── db/schema.sql             # Database schema
│   ├── middleware/authMiddleware.js
│   ├── routes/                   # Express route definitions
│   ├── server.js                 # App entry, Helmet, CORS, rate limiters
│   └── .env.example
├── frontend/
│   ├── public/                   # Hero morph videos, category images, SVGs
│   ├── src/
│   │   ├── api/axios.js          # Axios client (withCredentials: true)
│   │   ├── components/           # HeroGlass, Editorial3DBento, ProductCard, Loader, Skeletons
│   │   ├── context/              # AuthContext, CartContext, WishlistContext, ThemeContext
│   │   ├── pages/                # Home, Cart, Wishlist, Checkout, Orders, Profile, Admin, Auth
│   │   └── utils/                # Anime fly animations & friendly error mapper
│   └── .env.example
├── .gitignore
└── README.md
```

---

## 🚀 Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/Abhishek13177/Cartify.git
cd Cartify
```

### 2. Configure Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in DATABASE_URL, JWT_SECRET, STRIPE_SECRET_KEY, ADMIN_EMAIL, ADMIN_PASSWORD, HUGGINGFACE_API_KEY
npm start
```
Backend runs on `http://localhost:5000`.

### 3. Configure Frontend
```bash
cd ../frontend
npm install
cp .env.example .env
# Fill in VITE_API_URL=http://localhost:5000/api and VITE_STRIPE_PUBLISHABLE_KEY
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 📄 License

This project is licensed for personal viewing and evaluation only. Feel free to explore the code, but please do not redistribute or claim it as your own work.
