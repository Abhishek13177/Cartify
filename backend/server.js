import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js'; // 1. Import order router

dotenv.config();

// Fail closed if critical auth secret is missing
if (!process.env.JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET is missing from environment variables.');
  process.exit(1);
}

// Seeding function: This seeds mock ratings/reviews and orders so there is data on startup
const seedRatings = async () => {
  try {
    // Check if there are already reviews in the DB
    const reviewsCheck = await pool.query('SELECT COUNT(*)::int FROM reviews');
    if (reviewsCheck.rows[0].count > 0) {
      console.log("🌱 Ratings database already seeded");
      return;
    }

    // Fetch all catalog items and registered accounts to link reviews to
    const products = await pool.query('SELECT id FROM products');
    const users = await pool.query('SELECT id FROM users');

    if (products.rows.length === 0 || users.rows.length === 0) {
      console.log("⚠️ Seed skipped: No products or users in database.");
      return;
    }

    // Sample comments list for review generation
    const comments = [
      "Really high quality material, fits perfectly!",
      "Super comfortable and looks exactly like the photos.",
      "Good value for money. Highly recommend this brand.",
      "Decent quality, although shipping took a couple of days.",
      "Amazing aesthetic! Will definitely buy again."
    ];

    console.log("🌱 Seeding verified buyer reviews and orders...");
    for (const prod of products.rows) {
      // Pick 2 random users to create mock reviews for each product
      const shuffledUsers = [...users.rows].sort(() => 0.5 - Math.random());
      const selectedUsers = shuffledUsers.slice(0, Math.min(2, users.rows.length));

      for (const u of selectedUsers) {
        const rating = Math.floor(Math.random() * 3) + 3; // Random 3 to 5 stars
        const comment = comments[Math.floor(Math.random() * comments.length)];

        // Create a mock paid order so they qualify as verified buyers
        const orderRes = await pool.query(
          `INSERT INTO orders (user_id, total_amount, stripe_payment_id, status)
           VALUES ($1, $2, $3, $4) RETURNING id`,
          [u.id, 0.00, 'mock_seed_intent', 'Paid']
        );
        const orderId = orderRes.rows[0].id;

        // Associate the product with the mock order
        await pool.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
           VALUES ($1, $2, $3, $4)`,
          [orderId, prod.id, 1, 0.00]
        );

        // Save the review in the database
        await pool.query(
          `INSERT INTO reviews (product_id, user_id, rating, comment)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (product_id, user_id) DO NOTHING`,
          [prod.id, u.id, rating, comment]
        );
      }
    }
    console.log("✅ Seed database success!");
  } catch (err) {
    console.error("❌ Failed to seed database:", err.message);
  }
};

// Auto-initialize reviews table and admin user account
pool.query(`
  CREATE TABLE IF NOT EXISTS reviews (
      id SERIAL PRIMARY KEY,
      product_id INT REFERENCES products(id) ON DELETE CASCADE,
      user_id INT REFERENCES users(id) ON DELETE CASCADE,
      rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(product_id, user_id)
  );
`).then(async () => {
  console.log("✅ Reviews table initialized/verified");
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@cartify.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

    if (adminEmail && adminPassword) {
      // Generate salt and password hash for the administrator password
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(adminPassword, salt);

      // Verify if administrator account already exists in database
      const adminCheck = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [adminEmail]);
      if (adminCheck.rows.length === 0) {
        // Create new administrator account if it is missing
        await pool.query(
          `INSERT INTO users (name, email, password_hash, address, phone)
           VALUES ($1, $2, $3, $4, $5)`,
          ['System Administrator', adminEmail, passwordHash, 'Cartify HQ', '123-456-7890']
        );
        console.log(`👤 Admin user bootstrapped successfully! (${adminEmail})`);
      } else {
        // Force update password hash to sync with environment configuration
        await pool.query(
          `UPDATE users SET password_hash = $1 WHERE LOWER(email) = LOWER($2)`,
          [passwordHash, adminEmail]
        );
        console.log(`👤 Admin password synced to environment configuration! (${adminEmail})`);
      }
    }

    // Seed ratings and reviews data
    await seedRatings();
  } catch (dbErr) {
    console.error("❌ Failed to verify/bootstrap admin user:", dbErr.message);
  }
}).catch(err => {
  console.error("❌ Error initializing reviews table:", err);
});

const allowedOrigins = new Set(
  [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    process.env.FRONTEND_URL,
  ]
    .filter(Boolean)
    .map((o) => o.trim().replace(/\/+$/, ''))
);

const app = express();

// Security headers (allow cross-origin images/Stripe resources)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. curl, server-to-server)
    if (!origin) return callback(null, true);
    const normalized = origin.trim().replace(/\/+$/, '');
    if (allowedOrigins.has(normalized)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Rate limiters (generous enough for normal use/testing, stops abuse)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many payment requests. Please wait a moment and try again.' },
});

const searchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: [],
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/orders/create-payment-intent', paymentLimiter);
app.use('/api/orders/create-intent', paymentLimiter);
app.use('/api/orders/payment-intent', paymentLimiter);
app.use('/api/products/search', searchLimiter);

// Bind routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes); // 2. Mount order processing routes

// Global error handler (never leak stack traces or raw errors in production)
app.use((err, req, res, _next) => {
  console.error('Unhandled API error:', err.message);
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'Origin not allowed.' });
  }
  const status = err.status || 500;
  return res.status(status).json({
    message: process.env.NODE_ENV === 'production'
      ? 'Something went wrong on our end. Please try again.'
      : err.message || 'Internal server error',
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Cartify Full API active on http://localhost:${PORT}`));