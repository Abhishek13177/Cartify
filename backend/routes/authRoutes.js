import express from 'express';
import { registerUser, loginUser, logoutUser, getMe, updateProfile } from '../controllers/authController.js';
import { verifyUserToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Maps routes to http://localhost:5000/api/auth/register
router.post('/register', registerUser);

// Maps routes to http://localhost:5000/api/auth/login
router.post('/login', loginUser);

// Maps routes to http://localhost:5000/api/auth/logout
router.post('/logout', logoutUser);

// Maps routes to http://localhost:5000/api/auth/me
router.get('/me', verifyUserToken, getMe);

// Maps routes to http://localhost:5000/api/auth/profile
router.put('/profile', verifyUserToken, updateProfile);

export default router;