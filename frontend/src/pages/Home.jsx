import React, { useState, useEffect, useContext } from 'react';
import { motion } from 'framer-motion';
import ProductCard from '../components/ProductCard';
import HeroGlass from '../components/HeroGlass';
import Editorial3DBento from '../components/Editorial3DBento';
import ProductGridSkeleton from '../components/ProductGridSkeleton';
import Loader from '../components/Loader';
import API from '../api/axios';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowUpRight, X, Star, StarHalf, Search, Loader2 } from 'lucide-react';

const Home = () => {
  const { user } = useContext(AuthContext);
  const { addToCart } = useContext(CartContext);
  const [searchParams] = useSearchParams();

  // Support both 'q' and 'search' query parameters from the URL
  const queryParam = searchParams.get('q') || searchParams.get('search') || '';

  const [products, setProducts] = useState(() => {
    if (queryParam) return [];
    try {
      const cached = sessionStorage.getItem('cartify_products');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    if (queryParam) return true;
    try {
      return !sessionStorage.getItem('cartify_products');
    } catch {
      return true;
    }
  });
  const [selectedCategory, setSelectedCategory] = useState('');

  // Selected product state for modal overlay
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [productDetails, setProductDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Cache for instant split-second product modal loading
  const detailsCache = React.useRef(new Map());

  // Eligibility flag: true if this user has bought the product and can review it
  const [canReview, setCanReview] = useState(false);

  useEffect(() => {
    if (queryParam) {
      fetchSearch(queryParam);
    } else {
      fetchProducts();
    }
  }, [queryParam]);

  useEffect(() => {
    if (window.location.hash === '#categories-section') {
      setTimeout(() => {
        const el = document.getElementById('categories-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  }, []);

  // Retrieve details and eligibility check when product is opened
  useEffect(() => {
    if (selectedProductId) {
      fetchProductDetails(selectedProductId);
      if (user) {
        fetchReviewEligibility(selectedProductId);
      }
    } else {
      setProductDetails(null);
      setReviews([]);
      setNewRating(5);
      setNewComment('');
      setSubmitError('');
      setCanReview(false);
      setDetailsLoading(false);
      setReviewsLoading(false);
    }
  }, [selectedProductId, user]);

  const fetchProducts = async () => {
    try {
      const hasCached = sessionStorage.getItem('cartify_products');
      if (!hasCached) setLoading(true);
      const res = await API.get('/products');
      const data = Array.isArray(res.data) ? res.data : [];
      setProducts(data);
      try {
        sessionStorage.setItem('cartify_products', JSON.stringify(data));
      } catch {
        // Ignore storage quota errors
      }
    } catch (err) {
      console.error('Failed to load products:', err);
      setProducts((prev) => (prev.length ? prev : []));
    } finally {
      setLoading(false);
    }
  };

  const fetchSearch = async (queryVal) => {
    try {
      setLoading(true);
      const res = await API.post('/products/search', { query: queryVal });
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Vector search failed, falling back to frontend filter:', err);
      try {
        const res = await API.get('/products');
        const allProducts = Array.isArray(res.data) ? res.data : [];
        const filtered = allProducts.filter((p) => {
          const term = queryVal.toLowerCase();
          return (
            p.title?.toLowerCase().includes(term) ||
            p.description?.toLowerCase().includes(term) ||
            p.category?.toLowerCase().includes(term)
          );
        });
        setProducts(filtered);
      } catch (fallbackErr) {
        setProducts([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetails = (product) => {
    setSelectedProductId(product.id);

    // If full data with reviews is already cached, show immediately
    if (detailsCache.current.has(product.id)) {
      const cached = detailsCache.current.get(product.id);
      setProductDetails(cached.product || cached);
      setReviews(cached.reviews || []);
      setDetailsLoading(false);
      setReviewsLoading(false);
      return;
    }

    // Instant render: product details (title, image, price, category, etc.)
    // are already known and available from the catalog!
    setProductDetails(product);
    setReviews([]);
    setDetailsLoading(false);
    setReviewsLoading(true);
  };

  const fetchProductDetails = async (id) => {
    // If already in cache, load from cache
    if (detailsCache.current.has(id)) {
      const cached = detailsCache.current.get(id);
      setProductDetails(cached.product || cached);
      setReviews(cached.reviews || []);
      setDetailsLoading(false);
      setReviewsLoading(false);
      return;
    }

    try {
      const res = await API.get(`/products/${id}`);
      const freshProd = res.data.product || res.data;
      const freshReviews = res.data.reviews || [];

      // Save to client-side cache for 0ms subsequent views
      detailsCache.current.set(id, { product: freshProd, reviews: freshReviews });

      setProductDetails(freshProd);
      setReviews(freshReviews);
    } catch (err) {
      console.error("Failed to fetch product details:", err);
    } finally {
      setDetailsLoading(false);
      setReviewsLoading(false);
    }
  };

  const fetchReviewEligibility = async (id) => {
    try {
      const res = await API.get(`/products/${id}/can-review`);
      setCanReview(res.data.canReview);
    } catch (err) {
      setCanReview(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!newRating) {
      setSubmitError("Please select a rating.");
      return;
    }
    try {
      setSubmitError('');
      await API.post(`/products/${selectedProductId}/reviews`, {
        rating: newRating,
        comment: newComment
      });
      setNewComment('');
      // Invalidate cache so fresh review is loaded
      detailsCache.current.delete(selectedProductId);
      fetchProductDetails(selectedProductId);
      fetchProducts();
    } catch (err) {
      setSubmitError(
        getFriendlyErrorMessage(err, "We couldn't submit your review right now. Please try again.")
      );
    }
  };

  const handleCategoryClick = (category) => {
    setSelectedCategory((prev) => (prev === category ? '' : category));
    setTimeout(() => {
      const el = document.getElementById('shop-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const filteredProducts = products.filter((p) => {
    if (!selectedCategory) return true;

    const prodCat = p.category?.toLowerCase() || '';
    const selCat = selectedCategory.toLowerCase();

    // Group logic to match home & kitchen catalog names
    if (selCat === 'furniture') {
      return prodCat === 'furniture' || prodCat === 'home' || prodCat === 'kitchen';
    }
    return prodCat === selCat;
  });

  return (
    <>
      <main className="main-content-minimal">

        {/* 1. HERO 3D LIQUID GLASS SECTION (with integrated 4 categories) */}
        {!queryParam && (
          <HeroGlass
            selectedCategory={selectedCategory}
            onSelectCategory={handleCategoryClick}
            onShopNow={() => {
              const el = document.getElementById('shop-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}

        {/* 2.5 APPLE-STYLE 3D PERSPECTIVE BENTO SHOWCASE */}
        {!queryParam && (
          <Editorial3DBento onSelectCategory={handleCategoryClick} />
        )}

        {/* 3. PRODUCTS GRID SECTION */}
        <motion.section
          className="products-section"
          id="shop-section"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
        >
          <div className="section-header-minimal">
            <div>
              <h2 className="section-title-minimal">
                {queryParam ? `Results for "${queryParam}"` : 'Hot picks for you'}
              </h2>
              <p className="section-subtitle-minimal">Loved by thousands of shoppers worldwide.</p>
            </div>

            {!queryParam && (
              <div
                id="categories-section"
                className="tab-filters-minimal"
                style={{ scrollMarginTop: '110px' }}
              >
                <button
                  className={`tab-filter-btn ${selectedCategory === '' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('')}
                >
                  All Products
                </button>
                <button
                  className={`tab-filter-btn ${selectedCategory === 'Electronics' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('Electronics')}
                >
                  Gadgets & Tech
                </button>
                <button
                  className={`tab-filter-btn ${selectedCategory === 'Apparel' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('Apparel')}
                >
                  Clothing
                </button>
                <button
                  className={`tab-filter-btn ${selectedCategory === 'Furniture' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('Furniture')}
                >
                  Home & Lifestyle
                </button>
              </div>
            )}
          </div>

          {loading ? (
            <ProductGridSkeleton count={8} />
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">No products found in this category.</div>
          ) : (
            <div className="products-grid-wrapper">
              <div className="product-grid-minimal">
                {filteredProducts.map((p) => (
                  <motion.div
                    key={p.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ProductCard
                      product={p}
                      onViewDetails={() => handleOpenDetails(p)}
                    />
                  </motion.div>
                ))}

                {/* Inline Promo Banner Card (inserted inside the grid) */}
                {!queryParam && filteredProducts.length > 2 && (
                  <motion.div
                    className="grid-promo-card-banner"
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                  >
                    <span className="gpc-badge">Limited Time Only</span>
                    <h3 className="gpc-title">Save 40% on select lifestyle essentials.</h3>
                    <p className="gpc-desc">Upgrade your desk setup with our premium collection.</p>
                    <button
                      className="gpc-btn"
                      onClick={() => handleCategoryClick('Furniture')}
                    >
                      View Collection &rarr;
                    </button>
                  </motion.div>
                )}
              </div>
            </div>
          )}
        </motion.section>
      </main>

      {/* Product Details Modal Overlay */}
      {selectedProductId && (
        <div className="details-overlay" onClick={() => setSelectedProductId(null)}>
          <div className="details-modal" onClick={(e) => e.stopPropagation()}>
            <button className="details-close-btn" onClick={() => setSelectedProductId(null)}>
              <X size={20} />
            </button>

            {detailsLoading ? (
              <Loader text="Loading Details" />
            ) : productDetails ? (
              <>
                <div className="details-image-section">
                  <img
                    src={productDetails.image_url || 'https://via.placeholder.com/600'}
                    alt={productDetails.title}
                    className="details-image"
                  />
                  <span className="details-category">{productDetails.category}</span>
                </div>

                <div className="details-info-section">
                  <div>
                    <h2 className="details-title">{productDetails.title}</h2>
                    <div className="product-rating-row" style={{ marginTop: '0.5rem', fontSize: '1rem' }}>
                      <div className="stars-display-gold">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const numRating = Number(productDetails.average_rating) || 0;
                          if (numRating >= star) {
                            return (
                              <span key={star} style={{ marginRight: '2px', display: 'inline-flex' }}>
                                <Star size={14} fill="#f59e0b" color="#f59e0b" />
                              </span>
                            );
                          } else if (numRating >= star - 0.5) {
                            return (
                              <span key={star} style={{ marginRight: '2px', display: 'inline-flex' }}>
                                <StarHalf size={14} fill="#f59e0b" color="#f59e0b" />
                              </span>
                            );
                          } else {
                            return (
                              <span key={star} style={{ marginRight: '2px', display: 'inline-flex' }}>
                                <Star size={14} fill="transparent" color="#cbd5e1" />
                              </span>
                            );
                          }
                        })}
                      </div>
                      <span style={{ fontWeight: 600, marginLeft: '0.5rem' }}>
                        {productDetails.average_rating ? parseFloat(productDetails.average_rating).toFixed(1) : '0.0'}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        ({productDetails.review_count || 0} reviews)
                      </span>
                    </div>
                  </div>

                  <div className="details-price-row">
                    <span className="details-price">
                      ₹{parseFloat(productDetails.price || 0).toLocaleString('en-IN')}
                    </span>
                    <span className={`details-status ${productDetails.inventory > 0 ? 'in-stock' : 'out-of-stock'}`}>
                      {productDetails.inventory > 0 ? `${productDetails.inventory} in stock` : 'Out of stock'}
                    </span>
                  </div>

                  <div>
                    <h4 className="details-description-title">About this product</h4>
                    <p className="details-description">{productDetails.description}</p>
                  </div>

                  <button
                    onClick={() => {
                      addToCart(productDetails);
                      setSelectedProductId(null);
                    }}
                    disabled={productDetails.inventory <= 0}
                    className="details-add-btn"
                    style={{
                      opacity: productDetails.inventory <= 0 ? 0.5 : 1,
                      cursor: productDetails.inventory <= 0 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {productDetails.inventory > 0 ? 'Add to Cart' : 'Out of Stock'}
                  </button>

                  <div className="details-reviews-section">
                    <h3 className="reviews-header">Customer Reviews</h3>

                    {user && canReview ? (
                      <form onSubmit={handleReviewSubmit} className="review-form">
                        <h4>Share your thoughts</h4>
                        {submitError && <div className="auth-error">{submitError}</div>}

                        <div className="rating-input-row">
                          <span className="rating-input-label">Your Rating:</span>
                          <div className="interactive-stars">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <span
                                key={star}
                                onClick={() => setNewRating(star)}
                                style={{ cursor: 'pointer', marginRight: '4px' }}
                              >
                                <Star
                                  size={18}
                                  fill={star <= newRating ? "#f59e0b" : "transparent"}
                                  color={star <= newRating ? "#f59e0b" : "#cbd5e1"}
                                />
                              </span>
                            ))}
                          </div>
                        </div>

                        <textarea
                          placeholder="Write your review here..."
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          className="review-textarea"
                          required
                        ></textarea>

                        <button type="submit" className="review-submit-btn">
                          Submit Review
                        </button>
                      </form>
                    ) : user ? (
                      <div className="review-form" style={{ alignItems: 'center', textAlign: 'center' }}>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                          Only verified buyers who have purchased this product can leave a review.
                        </p>
                      </div>
                    ) : (
                      <div className="review-form" style={{ alignItems: 'center', textAlign: 'center' }}>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                          Please log in to submit a rating and review for this product.
                        </p>
                      </div>
                    )}

                    <div className="reviews-list">
                      {reviewsLoading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', padding: '1.5rem 1rem', color: 'var(--text-secondary)' }}>
                          <Loader2 size={22} className="animate-spin" style={{ color: 'var(--accent-primary)' }} />
                          <span style={{ fontSize: '0.85rem' }}>Loading reviews...</span>
                        </div>
                      ) : reviews.length === 0 ? (
                        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem', padding: '1rem' }}>
                          No reviews yet. Be the first to review this product!
                        </p>
                      ) : (
                        reviews.map((rev) => (
                          <div key={rev.id} className="review-card">
                            <div className="review-card-header">
                              <span className="reviewer-name">{rev.reviewer_name}</span>
                              <div className="stars-display-gold">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <span key={star} style={{ marginRight: '2px' }}>
                                    <Star
                                      size={12}
                                      fill={star <= rev.rating ? "#f59e0b" : "transparent"}
                                      color={star <= rev.rating ? "#f59e0b" : "#e2e8f0"}
                                    />
                                  </span>
                                ))}
                              </div>
                              <span className="review-date">
                                {new Date(rev.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            {rev.comment && <p className="review-comment">{rev.comment}</p>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state" style={{ width: '100%', padding: '6rem' }}>
                Product details not available.
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default Home;