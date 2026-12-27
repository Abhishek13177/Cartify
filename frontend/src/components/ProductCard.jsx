import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { WishlistContext } from '../context/WishlistContext';
import { Heart, ShoppingCart, Star, StarHalf } from 'lucide-react';
import { flyToWishlist, popHeartButton, removeHeartBurst, flyToCart } from '../utils/flyToWishlist';

const ProductCard = ({ product, onViewDetails }) => {
  const { user } = useContext(AuthContext);
  const { cart, addToCart, updateQuantity } = useContext(CartContext);
  const { addToWishlist, removeFromWishlist, isWishlisted } = useContext(WishlistContext);
  const navigate = useNavigate();

  const cartItem = cart.find((item) => item.id === product.id);
  const inCartQty = cartItem?.quantity || 0;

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

  return (
    <div className="product-card-minimal" onClick={onViewDetails}>
      {/* Image box wrapper */}
      <div className="card-image-box">
        <img
          src={product.image_url || 'https://via.placeholder.com/300'}
          alt={product.title}
          className="card-image-minimal"
        />

        {/* Custom Price Tag Overlay at Top-Right */}
        <span className="card-price-overlay">
          ₹{parseFloat(product.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </span>

        {/* Wishlist Heart Button at Top-Left */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (!user) {
              navigate('/login');
              return;
            }
            if (isWishlisted(product.id)) {
              removeHeartBurst(e.currentTarget);
              removeFromWishlist(product.id);
            } else {
              popHeartButton(e.currentTarget);
              flyToWishlist(e.currentTarget);
              addToWishlist(product);
            }
          }}
          className={`card-wishlist-btn ${isWishlisted(product.id) ? 'active' : ''}`}
          title={isWishlisted(product.id) ? "Remove from Wishlist" : "Add to Wishlist"}
        >
          <Heart 
            size={16} 
            fill={isWishlisted(product.id) ? "#f43f5e" : "transparent"} 
            color={isWishlisted(product.id) ? "#f43f5e" : "currentColor"} 
          />
        </button>
      </div>

      {/* Info Section below image box */}
      <div className="card-info-box">
        <h3 className="card-title-minimal">{product.title}</h3>
        {renderStars(product.average_rating || 0)}
        
        {/* Add to Cart or In-Cart Quantity Stepper */}
        {inCartQty > 0 ? (
          <div
            className="card-pill-btn"
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0.35rem 0.5rem',
              cursor: 'default',
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateQuantity(product.id, inCartQty - 1);
              }}
              aria-label="Decrease quantity"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                border: 'none',
                background: 'rgba(255, 255, 255, 0.22)',
                color: '#ffffff',
                fontSize: '1.05rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              −
            </button>
            <span style={{ fontWeight: 700, fontSize: '0.88rem', letterSpacing: '0.02em' }}>
              {inCartQty} in Cart
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                updateQuantity(product.id, inCartQty + 1);
              }}
              aria-label="Increase quantity"
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                border: 'none',
                background: 'rgba(255, 255, 255, 0.22)',
                color: '#ffffff',
                fontSize: '1.05rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              +
            </button>
          </div>
        ) : (
          <button
            className="card-pill-btn"
            onClick={(e) => {
              e.stopPropagation();
              if (!user) {
                navigate('/login');
                return;
              }
              flyToCart(e.currentTarget);
              addToCart(product);
            }}
          >
            <ShoppingCart size={14} style={{ marginRight: '6px', display: 'inline-block', verticalAlign: 'middle', marginTop: '-2px' }} />
            <span className="desktop-btn-text">Add to Cart</span>
            <span className="mobile-btn-text">Add</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductCard;