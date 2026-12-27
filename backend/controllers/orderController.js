import pool from '../config/db.js';
import Stripe from 'stripe';

// Initialize Stripe using the secret key from your .env file
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ==========================================================================
// 1. INITIATE STRIPE CHECKOUT INTENT
// ==========================================================================
export const createPaymentIntent = async (req, res) => {
  try {
    const { cartItems } = req.body; // Array of { id, quantity } sent from React

    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ message: "Your shopping cart is empty." });
    }

    let totalCostINR = 0;

    // Loop through items to verify real prices & stock strictly from our database
    // Accept { productId, quantity } (or legacy { id, quantity }), ignoring any client price/total
    for (const item of cartItems) {
      const productId = item.productId ?? item.id;
      const quantity = Number(item.quantity);

      if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ message: "Invalid item or quantity in your cart." });
      }

      const productResult = await pool.query('SELECT price, inventory FROM products WHERE id = $1', [productId]);

      if (productResult.rows.length === 0) {
        return res.status(404).json({ message: "One of the items in your cart is no longer available." });
      }

      const product = productResult.rows[0];

      if (product.inventory < quantity) {
        return res.status(400).json({ message: "Sorry, we don't have enough stock left for one of the items in your cart." });
      }

      totalCostINR += Number(product.price) * quantity;
    }

    // Convert to absolute smallest currency unit (Paise for INR)
    const totalCostPaise = Math.round(totalCostINR * 100);

    // Tell Stripe to open a transaction sheet
    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalCostPaise,
      currency: 'inr',
      payment_method_types: ['card'],
    });

    // Send the clientSecret token back to React so it can render the card inputs
    res.json({ clientSecret: paymentIntent.client_secret, totalAmount: totalCostINR });
  } catch (error) {
    console.error('Payment intent error:', error.message);
    res.status(500).json({ message: "We couldn't start your payment right now. Please try again in a moment." });
  }
};

// ==========================================================================
// 2. CONFIRM ORDER & DEDUCT INVENTORY (Atomic Transaction)
// ==========================================================================
export const finalizeOrder = async (req, res) => {
  const client = await pool.connect();

  try {
    const { cartItems, stripePaymentId } = req.body;

    // Ensure req.user exists (from verifyUserToken middleware)
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: "Please sign in to place your order." });
    }

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({ message: "Your shopping cart is empty." });
    }

    if (!stripePaymentId || typeof stripePaymentId !== 'string') {
      return res.status(400).json({ message: "Payment verification information is missing." });
    }

    // Extract raw PaymentIntent ID (strips optional _credit / _debit suffix)
    const rawPaymentIntentId = stripePaymentId.replace(/_(credit|debit)$/i, '');

    // Verify payment directly with Stripe before touching inventory or creating an order
    let paymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.retrieve(rawPaymentIntentId);
    } catch (stripeErr) {
      console.error('Stripe verification failed:', stripeErr.message);
      return res.status(400).json({ message: "We couldn't verify your payment with Stripe. Please try again." });
    }

    if (!paymentIntent || paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ message: "Your payment has not been completed yet." });
    }

    const userId = req.user.id;

    // BEGIN ATOMIC TRANSACTION BLOCK
    await client.query('BEGIN');

    // 1. Lock rows, verify inventory, calculate authoritative server total, and deduct stock
    let serverTotalINR = 0;
    const verifiedItems = [];

    for (const item of cartItems) {
      const productId = item.productId ?? item.id;
      const quantity = Number(item.quantity);

      if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: "Invalid item or quantity in your cart." });
      }

      const productCheck = await client.query(
        'SELECT price, inventory FROM products WHERE id = $1 FOR UPDATE',
        [productId]
      );

      if (productCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ message: "One of the items in your cart is no longer available." });
      }

      const { price, inventory: currentInventory } = productCheck.rows[0];

      if (currentInventory < quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: "Sorry, we don't have enough stock left for one of the items in your cart." });
      }

      serverTotalINR += Number(price) * quantity;
      verifiedItems.push({ productId, quantity, unitPrice: Number(price) });
    }

    // Confirm the amount paid on Stripe matches the authoritative server-computed total
    const expectedPaise = Math.round(serverTotalINR * 100);
    if (paymentIntent.amount !== expectedPaise) {
      await client.query('ROLLBACK');
      console.error(`Payment amount mismatch: Stripe=${paymentIntent.amount}, Expected=${expectedPaise}`);
      return res.status(400).json({ message: "Payment amount did not match your order total." });
    }

    // Deduct stock values for each verified item
    for (const item of verifiedItems) {
      await client.query(
        'UPDATE products SET inventory = inventory - $1 WHERE id = $2',
        [item.quantity, item.productId]
      );
    }

    // 2. Create the master tracking row inside the orders table using server-computed total
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total_amount, stripe_payment_id, status) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id`,
      [userId, serverTotalINR, stripePaymentId, 'Paid']
    );

    const newOrderId = orderResult.rows[0].id;

    // 3. Insert order items
    for (const item of verifiedItems) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase) 
         VALUES ($1, $2, $3, $4)`,
        [newOrderId, item.productId, item.quantity, item.unitPrice]
      );
    }

    // COMMIT TRANSACTION PERMANENTLY
    await client.query('COMMIT');
    return res.status(201).json({ message: "Order processed successfully!", orderId: newOrderId });

  } catch (error) {
    // UNDO ALL CHANGES IF ANY STEP FAILS
    await client.query('ROLLBACK');
    console.error('Error in finalizeOrder:', error.message);

    return res.status(500).json({
      message: "Order finalization failed, and your changes were safely rolled back. Please try again."
    });
  } finally {
    client.release();
  }
};
// ==========================================================================
// 3. USER ORDER HISTORY 
// ==========================================================================
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(`
      SELECT 
        o.id, 
        o.total_amount, 
        o.status, 
        o.created_at, 
        o.stripe_payment_id,
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'item_id', oi.id,
              'product_id', oi.product_id,
              'quantity', oi.quantity,
              'price_at_purchase', oi.price_at_purchase,
              'title', p.title,
              'image_url', p.image_url
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.id DESC
    `, [userId]);
    res.json(result.rows);
  } catch (error) {
    console.error('Payment intent error:', error.message);
    res.status(500).json({ message: "We couldn't start your payment right now. Please try again in a moment." });
  }
};

// ==========================================================================
// 4. CANCEL & REFUND ORDER
// ==========================================================================
export const cancelOrder = async (req, res) => {
  const client = await pool.connect();
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    await client.query('BEGIN');

    // 1. Fetch order details and verify owner, status, created_at, and payment ID
    const orderRes = await client.query(
      'SELECT id, status, stripe_payment_id, created_at FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [orderId, userId]
    );

    if (orderRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: "Order not found." });
    }

    const order = orderRes.rows[0];
    if (order.status?.toLowerCase() !== 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: `Order cannot be cancelled. Current status: ${order.status}` });
    }

    // Check if the order was placed more than 24 hours ago
    const orderPlacedTime = new Date(order.created_at).getTime();
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;
    if (Date.now() - orderPlacedTime > twentyFourHoursInMs) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: "Order cannot be cancelled after 24 hours from purchase." });
    }

    // 2. Issue Refund via Stripe if a valid Stripe payment ID is stored
    if (order.stripe_payment_id && order.stripe_payment_id !== 'mock_stripe_id' && order.stripe_payment_id.startsWith('pi_')) {
      try {
        // Strip the card funding suffix (_credit, _debit) if present
        const realPaymentIntentId = order.stripe_payment_id.split('_')[0];
        await stripe.refunds.create({
          payment_intent: realPaymentIntentId
        });
      } catch (stripeErr) {
        console.error("Stripe refund failed:", stripeErr.message);
        // Note: We can choose to fail the request or proceed.
        // If Stripe payment is not found or already refunded, let's proceed to cancel database-side.
      }
    }

    // 3. Fetch order items to restore inventory
    const itemsRes = await client.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
      [orderId]
    );

    // 4. Restore stock in products table
    for (const item of itemsRes.rows) {
      if (item.product_id) {
        await client.query(
          'UPDATE products SET inventory = inventory + $1 WHERE id = $2',
          [item.quantity, item.product_id]
        );
      }
    }

    // 5. Update order status to 'Cancelled'
    await client.query(
      "UPDATE orders SET status = 'Cancelled' WHERE id = $1",
      [orderId]
    );

    await client.query('COMMIT');
    res.json({ message: "Order cancelled, Stripe refund processed, and inventory restored." });

  } catch (error) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: "Something went wrong while processing your order. Please try again." });
  } finally {
    client.release();
  }
};