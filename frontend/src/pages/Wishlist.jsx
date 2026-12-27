import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { WishlistContext } from '../context/WishlistContext';
import { CartContext } from '../context/CartContext';
import { Heart, ShoppingCart, Star, StarHalf } from 'lucide-react';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';
import { removeHeartBurst, flyToCart } from '../utils/flyToWishlist';

const Wishlist = () => {
  // Use wishlist and cart contexts to manage items
  const { wishlist, removeFromWishlist } = useContext(WishlistContext);
  const { addToCart } = useContext(CartContext);

  const renderStars = (rating) => {
    const numRating = Number(rating) || 0;
    return (
      <div className="stars-display-gold">
        {[1, 2, 3, 4, 5].map((star) => {
          if (numRating >= star) {
            return (
              <span key={star} style={{ marginRight: '2px', display: 'inline-flex' }}>
                <Star size={13} fill="#f59e0b" color="#f59e0b" />
              </span>
            );
          } else if (numRating >= star - 0.5) {
            return (
              <span key={star} style={{ marginRight: '2px', display: 'inline-flex' }}>
                <StarHalf size={13} fill="#f59e0b" color="#f59e0b" />
              </span>
            );
          } else {
            return (
              <span key={star} style={{ marginRight: '2px', display: 'inline-flex' }}>
                <Star size={13} fill="transparent" color="#cbd5e1" />
              </span>
            );
          }
        })}
      </div>
    );
  };

  // If the user hasn't favorited any products yet, show an empty state
  if (wishlist.length === 0) {
    return (
      <main className="main-content-minimal" style={{ position: 'relative' }}>
        <AmbientGlassBackdrop />
        <div className="empty-cart-state ambient-glass-card ambient-glass-page-content">
          <h2>Your Wishlist is Empty</h2>
          <p>Go to the home catalog and click the heart icon on products to save them here!</p>
          <Link to="/" className="btn-shop-now">
            Start Exploring
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content-minimal" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      <div className="ambient-glass-page-content">
      {/* Title & Back to Shopping button */}
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/" className="btn-secondary-link" style={{ paddingLeft: 0, fontWeight: 700 }}>
          ← Back to Shopping
        </Link>
      </div>
      
      <h1 className="page-title">My Wishlist</h1>
      
      {/* Grid listing all wishlisted products */}
      <div className="product-grid-minimal" style={{ marginTop: '1.5rem' }}>
        {wishlist.map((p) => (
          <div key={p.id} className="product-card-minimal">
            {/* Image box wrapper */}
            <div className="card-image-box">
              <img
                src={p.image_url || 'https://via.placeholder.com/300'}
                alt={p.title}
                className="card-image-minimal"
              />

              {/* Custom Price Tag Overlay at Top-Right */}
              <span className="card-price-overlay">
                ₹{parseFloat(p.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>

              {/* Absolute heart button to remove from wishlist */}
              <button
                onClick={(e) => {
                  removeHeartBurst(e.currentTarget);
                  removeFromWishlist(p.id);
                }}
                className="card-wishlist-btn active"
                style={{ position: 'absolute', top: '15px', left: '15px', right: 'auto' }}
                title="Remove from Wishlist"
              >
                <Heart size={16} fill="currentColor" color="currentColor" />
              </button>
            </div>

            {/* Info Section below image box */}
            <div className="card-info-box">
              <h3 className="card-title-minimal">{p.title}</h3>
              {renderStars(p.average_rating || 0)}
              
              <button 
                className="card-pill-btn"
                onClick={(e) => {
                  flyToCart(e.currentTarget);
                  addToCart(p);
                  removeFromWishlist(p.id);
                }}
              >
                <ShoppingCart size={14} style={{ marginRight: '6px', display: 'inline-block', verticalAlign: 'middle', marginTop: '-2px' }} />
                Move to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
      </div>
    </main>
  );
};

export default Wishlist;
