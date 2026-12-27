import pool from '../config/db.js';
import bcrypt from 'bcryptjs'; // Hashing library for secure passwords

// Helper function to fetch vector embeddings from Hugging Face for FREE
// Helper function to fetch vector embeddings from Hugging Face for FREE
const getEmbedding = async (text) => {
  try {
    const apiKey = process.env.HUGGINGFACE_API_KEY;
    if (!apiKey) {
      throw new Error("HUGGINGFACE_API_KEY is missing from your .env file!");
    }

    const response = await fetch(
      "https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction",
      {
        headers: { 
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        method: "POST",
        body: JSON.stringify({ inputs: text, options: { wait_for_model: true } }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Hugging Face API (${response.status}): ${errorText}`);
    }

    const result = await response.json();
    return Array.isArray(result[0]) ? result[0] : result;
  } catch (err) {
    console.error("Embedding Error Details:", err.message);
    throw err;
  }
};

// ==========================================================================
// 1. PUBLIC ENDPOINTS (Available to everyone)
// ==========================================================================

// Fetch all items to fill the standard React Home screen grid
export const getAllProducts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.id, p.title, p.description, p.category, p.price, p.inventory, p.image_url,
             COALESCE(AVG(r.rating), 0)::numeric(10,1) AS average_rating,
             COUNT(r.id)::int AS review_count
      FROM products p
      LEFT JOIN reviews r ON p.id = r.product_id
      GROUP BY p.id
      ORDER BY p.id DESC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// The Vector Search processing node
export const searchProducts = async (req, res) => {
  try {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!rawQuery) return res.status(400).json({ message: "Search term is required" });
    if (rawQuery.length > 200) return res.status(400).json({ message: "Search term is too long" });

    // 1. Convert text to a vector using Hugging Face
    const queryVector = await getEmbedding(rawQuery);

    // 2. Query Postgres with a distance threshold cutoff (e.g., <= 0.7)
    const result = await pool.query(
      `SELECT p.id, p.title, p.description, p.category, p.price, p.inventory, p.image_url,
              (p.embedding <=> $1::vector) AS distance,
              COALESCE(AVG(r.rating), 0)::numeric(10,1) AS average_rating,
              COUNT(r.id)::int AS review_count
       FROM products p
       LEFT JOIN reviews r ON p.id = r.product_id
       WHERE (p.embedding <=> $1::vector) < 0.7 
       GROUP BY p.id
       ORDER BY distance ASC 
       LIMIT 12`,
      [JSON.stringify(queryVector)]
    );

    // 3. ALWAYS return an array (will be [] if no matches found)
    res.json(result.rows);

  } catch (error) {
    console.error("Search error:", error.message);
    // On error, also return an empty array so React won't crash
    res.status(500).json([]);
  }
};

// ==========================================================================
// 2. ADMIN ACTIONS & USER CONTROL (Protected via Hardcoded Verification)
// ==========================================================================

// Add a brand new product catalog row (Includes vector creation)
export const adminAddProduct = async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const image_url = typeof req.body?.image_url === 'string' ? req.body.image_url.trim() : '';
    const price = Number(req.body?.price);
    const inventory = Number(req.body?.inventory);

    if (!title || !category || title.length > 200 || description.length > 3000) {
      return res.status(400).json({ message: "Please provide valid product title, category, and description." });
    }
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ message: "Product price must be a positive number." });
    }
    if (!Number.isInteger(inventory) || inventory < 0) {
      return res.status(400).json({ message: "Inventory must be a non-negative whole number." });
    }

    // Try automated vector generation (non-blocking if HF quota is exhausted)
    let productVectorJson = null;
    try {
      const combinedText = `${title} ${description}`;
      const productVector = await getEmbedding(combinedText);
      if (productVector) {
        productVectorJson = JSON.stringify(productVector);
      }
    } catch (embedErr) {
      console.warn('Skipping embedding generation on product add:', embedErr.message);
    }

    // Insert clean rows along with the vector array (or NULL if unavailable)
    const result = await pool.query(
      `INSERT INTO products (title, description, category, price, inventory, image_url, embedding)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, title, price, inventory`,
      [title, description, category, price, inventory, image_url, productVectorJson]
    );

    res.status(201).json({ message: "Product added successfully!", product: result.rows[0] });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Remove a specific product matching the selected ID
export const adminDeleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM products WHERE id = $1', [id]);
    res.json({ message: `Product ID ${id} deleted successfully.` });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin metrics tracking: Monitor all registered user identities
export const adminGetAllUsers = async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, email, address, phone, created_at FROM users ORDER BY id DESC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin action: Delete a user account row
export const adminDeleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ message: `User account ID ${id} removed from Cartify.` });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Fetch a single product details with its reviews
export const getProductDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Fetch product info and reviews in parallel for maximum speed
    const [productResult, reviewsResult] = await Promise.all([
      pool.query(
        `SELECT p.id, p.title, p.description, p.category, p.price, p.inventory, p.image_url,
                COALESCE(AVG(r.rating), 0)::numeric(10,1) AS average_rating,
                COUNT(r.id)::int AS review_count
         FROM products p
         LEFT JOIN reviews r ON p.id = r.product_id
         WHERE p.id = $1
         GROUP BY p.id`,
        [id]
      ),
      pool.query(
        `SELECT r.id, r.rating, r.comment, r.created_at, u.name as reviewer_name, u.id as reviewer_id
         FROM reviews r
         JOIN users u ON r.user_id = u.id
         WHERE r.product_id = $1
         ORDER BY r.created_at DESC`,
        [id]
      )
    ]);

    if (productResult.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      product: productResult.rows[0],
      reviews: reviewsResult.rows
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Add or update a product review
export const addOrUpdateReview = async (req, res) => {
  try {
    const { id } = req.params; // Product ID from URL parameters
    const rating = Number(req.body?.rating);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const userId = req.user.id; // User ID from decoded authorization token

    // Strict validation: Rating must be an integer between 1 and 5, comment capped at 1000 chars
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
    }
    if (comment.length > 1000) {
      return res.status(400).json({ message: "Review comment must be 1000 characters or fewer." });
    }

    // Safety check: Verify this user has actually bought and paid for this product
    const purchaseCheck = await pool.query(
      `SELECT 1 FROM orders o
       JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = $1 AND oi.product_id = $2 AND o.status = 'Paid'`,
      [userId, id]
    );

    // If no paid orders with this product are found, reject the review submission
    if (purchaseCheck.rows.length === 0) {
      return res.status(403).json({ 
        message: "Access Denied: You must purchase this product before writing a review." 
      });
    }

    // Save or update the user's review in the database
    const result = await pool.query(
      `INSERT INTO reviews (product_id, user_id, rating, comment)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (product_id, user_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment
       RETURNING id, rating, comment, created_at`,
      [id, userId, rating, comment]
    );

    res.status(201).json({
      message: "Review submitted successfully",
      review: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Check if a user is eligible to rate/review a specific product
export const checkCanReview = async (req, res) => {
  try {
    const { id } = req.params; // Product ID from URL parameters
    const userId = req.user.id; // User ID from decoded authorization token

    // Check if the user has a paid order with this product
    const purchaseCheck = await pool.query(
      `SELECT 1 FROM orders o
       JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = $1 AND oi.product_id = $2 AND o.status = 'Paid'`,
      [userId, id]
    );

    // Return true if they have bought the product, false otherwise
    res.json({ canReview: purchaseCheck.rows.length > 0 });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin action: Update a user profile
export const adminUpdateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, address, phone } = req.body;

    const result = await pool.query(
      `UPDATE users 
       SET name = COALESCE($1, name), 
           email = COALESCE($2, email),
           address = COALESCE($3, address), 
           phone = COALESCE($4, phone) 
       WHERE id = $5 
       RETURNING id, name, email, address, phone`,
      [name, email, address, phone, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({
      message: "User updated successfully by administrator",
      user: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin action: Get general analytics stats
export const adminGetStats = async (req, res) => {
  try {
    const productsRes = await pool.query('SELECT COUNT(*)::int as count FROM products');
    const ordersRes = await pool.query('SELECT COUNT(*)::int as count FROM orders');
    const usersRes = await pool.query('SELECT COUNT(*)::int as count FROM users');
    res.json({
      totalProducts: productsRes.rows[0].count,
      totalOrders: ordersRes.rows[0].count,
      totalUsers: usersRes.rows[0].count,
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin action: Update a product catalog details and inventory levels
export const adminUpdateProduct = async (req, res) => {
  try {
    const { id } = req.params; // Product ID from URL parameters
    const { title, description, category, price, inventory, image_url } = req.body; // Updated product details

    // 1. Fetch existing product details from database
    const existing = await pool.query('SELECT title, description FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Product not found." });
    }

    const currentProduct = existing.rows[0];
    const finalTitle = title !== undefined && title !== null ? title : currentProduct.title;
    const finalDescription = description !== undefined && description !== null ? description : currentProduct.description;

    // 2. Try to generate updated vector embedding (non-blocking so edits still save if HF quota is exhausted)
    let productVectorJson = null;
    try {
      const combinedText = `${finalTitle} ${finalDescription}`;
      const productVector = await getEmbedding(combinedText);
      if (productVector) {
        productVectorJson = JSON.stringify(productVector);
      }
    } catch (embedErr) {
      console.warn('Skipping embedding update on product edit:', embedErr.message);
    }

    // 3. Update query targeting the product ID and replacing fields (COALESCE falls back to existing values if null)
    const result = await pool.query(
      `UPDATE products 
       SET title = COALESCE($1, title), 
           description = COALESCE($2, description), 
           category = COALESCE($3, category), 
           price = COALESCE($4, price), 
           inventory = COALESCE($5, inventory), 
           image_url = COALESCE($6, image_url),
           embedding = COALESCE($7, embedding)
       WHERE id = $8 
       RETURNING *`,
      [title, description, category, price, inventory, image_url, productVectorJson, id]
    );

    res.json({
      message: "Product updated successfully!",
      product: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin action: Retrieve admin's own profile parameters
export const adminGetSelf = async (req, res) => {
  try {
    // Resolve email identifier for administrative identity
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@cartify.com';
    const result = await pool.query('SELECT name, email, address, phone FROM users WHERE email = $1', [adminEmail]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Account not found." });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};

// Admin action: Update admin's own name, address, phone, and optional security password
export const adminUpdateSelf = async (req, res) => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@cartify.com';
    const { name, address, phone, password } = req.body;

    let queryText = `UPDATE users SET name = COALESCE($1, name), address = COALESCE($2, address), phone = COALESCE($3, phone)`;
    let queryParams = [name, address, phone];

    // If password parameter is supplied, salt and hash it to update database records
    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      queryText += `, password_hash = $4 WHERE email = $5 RETURNING id, name, email, address, phone`;
      queryParams.push(passwordHash, adminEmail);
    } else {
      queryText += ` WHERE email = $4 RETURNING id, name, email, address, phone`;
      queryParams.push(adminEmail);
    }

    const result = await pool.query(queryText, queryParams);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User account not found." });
    }

    res.json({
      message: "Admin details updated successfully!",
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ message: "Something went wrong on our end. Please try again." });
  }
};