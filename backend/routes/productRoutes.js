import express from 'express';
import { 
  getAllProducts, 
  searchProducts, 
  adminAddProduct, 
  adminDeleteProduct, 
  adminGetAllUsers, 
  adminDeleteUser,
  getProductDetails,
  addOrUpdateReview,
  adminUpdateUser,
  adminGetStats,
  checkCanReview,
  adminUpdateProduct
} from '../controllers/productController.js';
import { verifyAdmin, verifyUserToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public Routes (Accessible by everyone)
router.get('/', getAllProducts);
router.post('/search', searchProducts);
router.get('/:id', getProductDetails);

// User Protected Routes (Requires a valid token)
// Submit or update a product review
router.post('/:id/reviews', verifyUserToken, addOrUpdateReview);
// Check if user is verified buyer and can review
router.get('/:id/can-review', verifyUserToken, checkCanReview);

// Admin Protected Routes (Pass through check middleware before running)
router.get('/admin/stats', verifyAdmin, adminGetStats);
router.post('/admin/add', verifyAdmin, adminAddProduct);
router.delete('/admin/product/:id', verifyAdmin, adminDeleteProduct);
router.get('/admin/users', verifyAdmin, adminGetAllUsers);
router.delete('/admin/user/:id', verifyAdmin, adminDeleteUser);
router.put('/admin/user/:id', verifyAdmin, adminUpdateUser);
// Edit product details, images, and inventory parameters
router.put('/admin/product/:id', verifyAdmin, adminUpdateProduct);

export default router;