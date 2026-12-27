import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const getCookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };
};

// ==========================================
// REGISTER A NEW USER
// ==========================================
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please fill in all registration fields." });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    // Password strength validation (min 6 chars, at least one number and one letter/special character)
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }
    const hasNumber = /\d/.test(password);
    const hasLetterOrSpecial = /[a-zA-Z!@#$%^&*(),.?":{}|<>]/.test(password);
    if (!hasNumber || !hasLetterOrSpecial) {
      return res.status(400).json({ message: "Password must contain at least one number and one letter or special character." });
    }

    const userExistCheck = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExistCheck.rows.length > 0) {
      return res.status(400).json({ message: "An account with this email already exists." });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await pool.query(
      `INSERT INTO users (name, email, password_hash) 
       VALUES ($1, $2, $3) 
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash]
    );

    const role = newUser.rows[0].email === (process.env.ADMIN_EMAIL || 'admin@cartify.com') ? 'admin' : 'user';
    const token = jwt.sign(
      { id: newUser.rows[0].id, email: newUser.rows[0].email, role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.cookie('token', token, {
      ...getCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      message: "User account created successfully!",
      user: {
        ...newUser.rows[0],
        role
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// ==========================================
// USER LOGIN
// ==========================================
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Please enter both email and password." });
    }

    const userResult = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (userResult.rows.length === 0) {
      return res.status(400).json({ message: "Incorrect email or password." });
    }

    const user = userResult.rows[0];

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect email or password." });
    }

    const adminConfigEmail = (process.env.ADMIN_EMAIL || 'admin@cartify.com').toLowerCase();
    const role = user.email.toLowerCase() === adminConfigEmail ? 'admin' : 'user';
    const token = jwt.sign(
      { id: user.id, email: user.email, role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.cookie('token', token, {
      ...getCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address,
        phone: user.phone,
        role
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// ==========================================
// USER LOGOUT
// ==========================================
export const logoutUser = async (req, res) => {
  res.clearCookie('token', getCookieOptions());
  res.json({ message: "Logged out successfully" });
};

// ==========================================
// GET LOGGED IN USER DETAILS
// ==========================================
export const getMe = async (req, res) => {
  try {
    const userResult = await pool.query('SELECT id, name, email, address, phone FROM users WHERE id = $1', [req.user.id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }
    const meUser = userResult.rows[0];
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@cartify.com').toLowerCase();
    res.json({
      user: {
        ...meUser,
        // Set 'admin' role if the profile email matches our configured admin address in environment variables
        role: meUser.email.toLowerCase() === adminEmail ? 'admin' : 'user'
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// ==========================================
// UPDATE USER PROFILE DETAILS
// ==========================================
export const updateProfile = async (req, res) => {
  try {
    const { name, address, phone } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `UPDATE users 
       SET name = COALESCE($1, name), 
           address = COALESCE($2, address), 
           phone = COALESCE($3, phone) 
       WHERE id = $4 
       RETURNING id, name, email, address, phone`,
      [name, address, phone, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    const updatedUser = result.rows[0];
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@cartify.com').toLowerCase();
    res.json({
      message: "Profile updated successfully!",
      user: {
        ...updatedUser,
        role: updatedUser.email.toLowerCase() === adminEmail ? 'admin' : 'user'
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};