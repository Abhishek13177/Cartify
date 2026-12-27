import express from 'express';
import { createPaymentIntent, finalizeOrder, getUserOrders, cancelOrder } from '../controllers/orderController.js';
import { verifyUserToken } from '../middleware/authMiddleware.js';

const router = express.Router();

// 1. Stripe PaymentIntent endpoints (prices & totals computed strictly server-side)
router.post('/create-payment-intent', createPaymentIntent);
router.post('/create-intent', createPaymentIntent);
router.post('/payment-intent', createPaymentIntent);

// 2. DB mutation finalization steps require verification loops
router.post('/finalize', verifyUserToken, finalizeOrder);

// 3. History logs require verification loops
router.get('/history', verifyUserToken, getUserOrders);

// 4. Cancel order and refund inventory
router.post('/:orderId/cancel', verifyUserToken, cancelOrder);

export default router;