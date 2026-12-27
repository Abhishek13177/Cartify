import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

export const verifyUserToken = (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }

  try {
    const verifiedData = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verifiedData;
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Your session has expired. Please sign in again.' });
  }
};

export const verifyAdmin = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ message: 'Please sign in as an administrator to continue.' });
  }

  try {
    const verifiedData = jwt.verify(token, process.env.JWT_SECRET);
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@cartify.com').toLowerCase();

    // Verify against authoritative database record, never trusting client headers/body
    const userResult = await pool.query('SELECT id, email FROM users WHERE id = $1', [verifiedData.id]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: 'Account not found. Please sign in again.' });
    }

    const dbUser = userResult.rows[0];
    const isAdmin = dbUser.email.toLowerCase() === adminEmail;

    if (!isAdmin) {
      return res.status(403).json({ message: 'Access denied. Administrator privileges required.' });
    }

    req.user = {
      id: dbUser.id,
      email: dbUser.email,
      role: 'admin',
    };
    return next();
  } catch (err) {
    return res.status(403).json({ message: 'Your session has expired. Please sign in again.' });
  }
};
