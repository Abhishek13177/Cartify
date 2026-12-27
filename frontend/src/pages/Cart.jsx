import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { WishlistContext } from '../context/WishlistContext';
import { Heart } from 'lucide-react';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';
import { flyToWishlist, popHeartButton } from '../utils/flyToWishlist';

const Cart = () => {
  const { cart, updateQuantity, removeFromCart, totalAmount } = useContext(CartContext);
  const { addToWishlist } = useContext(WishlistContext);
  const navigate = useNavigate();

  const [successMessage, setSuccessMessage] = useState('');

  // Automatically reset cart quantities if they exceed current item inventory
  useEffect(() => {
    cart.forEach((item) => {
      if (item.inventory !== undefined && item.quantity > item.inventory) {
        updateQuantity(item.id, item.inventory);
      }
    });
  }, [cart, updateQuantity]);

  const handleMoveToWishlist = (item) => {
    addToWishlist(item);
    removeFromCart(item.id);
    setSuccessMessage(`Successfully added "${item.title}" to your wishlist.`);
    // Automatically clear the success banner after 4 seconds
    const timer = setTimeout(() => {
      setSuccessMessage('');
    }, 4000);
    return () => clearTimeout(timer);
  };

  const successBanner = successMessage && (
    <div 
      className="success-banner" 
      style={{
        padding: '1rem',
        marginBottom: '1.5rem',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderLeft: '4px solid #10b981',
        color: '#10b981',
        borderRadius: '8px',
        fontWeight: 600,
        fontSize: '0.95rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        animation: 'fadeIn 0.3s ease'
      }}
    >
      <span>{successMessage}</span>
      <button 
        onClick={() => setSuccessMessage('')}
        style={{
          background: 'none',
          border: 'none',
          color: '#10b981',
          cursor: 'pointer',
          fontSize: '1rem',
          fontWeight: 'bold',
          padding: '0 0.5rem'
        }}
      >
        ✕
      </button>
    </div>
  );

  if (cart.length === 0) {
    return (
      <div className="main-content" style={{ position: 'relative' }}>
        <AmbientGlassBackdrop />
        {successBanner}
        <div className="empty-cart-state ambient-glass-card ambient-glass-page-content">
          <h2>Your Shopping Cart is Empty</h2>
          <p>Explore our catalog to add items to your cart.</p>
          <Link to="/" className="btn-shop-now">
            Start Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      {successBanner}
      <div className="cart-wrapper ambient-glass-page-content">
        
        {/* Left Section: Item List */}
        <div className="cart-left-section">
          <h1 className="cart-header-title">Shopping Cart</h1>

          <div className="cart-items-container">
            {cart.map((item) => {
              const maxStock = item.inventory ?? Infinity;
              const isMaxStockReached = item.quantity >= maxStock;

              return (
                 <div key={item.id} className="cart-row">
                  {/* Left: Rounded image wrapper */}
                  <div className="cart-row-img-wrapper">
                    <img
                      src={item.image_url || 'https://via.placeholder.com/80'}
                      alt={item.title}
                      className="cart-row-img"
                    />
                  </div>

                  {/* Middle: Details (Title, ID, Price) */}
                  <div className="cart-row-details">
                    <h3 className="cart-item-name">{item.title}</h3>
                    <span className="cart-item-code">#{item.id}</span>
                    <div className="cart-row-price">
                      ₹{parseFloat(item.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </div>
                  </div>

                  {/* Right: Actions (Remove Button & Quantity Pill) */}
                  <div className="cart-row-actions">
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '8px' }}>
                      <button 
                        onClick={(e) => {
                          popHeartButton(e.currentTarget);
                          flyToWishlist(e.currentTarget);
                          handleMoveToWishlist(item);
                        }} 
                        className="cart-row-wishlist"
                        title="Move to Wishlist"
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-secondary)',
                          transition: 'color 0.2s ease, transform 0.2s ease',
                          padding: '0.2rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = 'var(--accent-primary)';
                          e.currentTarget.style.transform = 'scale(1.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = 'var(--text-secondary)';
                          e.currentTarget.style.transform = 'scale(1)';
                        }}
                      >
                        <Heart size={18} />
                      </button>
                      <button 
                        onClick={() => removeFromCart(item.id)} 
                        className="cart-row-remove"
                        title="Remove item"
                      >
                        ✕
                      </button>
                    </div>
                    
                    <div className="quantity-pill-control">
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity - 1)} 
                        className="qty-pill-btn"
                      >
                        −
                      </button>
                      <span className="qty-pill-value">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={isMaxStockReached}
                        className="qty-pill-btn"
                        style={{ 
                          opacity: isMaxStockReached ? 0.3 : 1,
                          cursor: isMaxStockReached ? 'not-allowed' : 'pointer'
                        }}
                        title={isMaxStockReached ? `Maximum available stock: ${maxStock}` : ''}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Subtotal Row at bottom of list */}
          <div className="cart-subtotal-footer">
            <span className="subtotal-label">Subtotal</span>
            <span className="subtotal-value">
              ₹{totalAmount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Right Section: Order Summary */}
        <div className="cart-right-section">
          <h2 className="summary-title">Order Summary</h2>

          <div className="checkout-pricing-breakdown" style={{ marginTop: 0, borderTop: 'none' }}>
            <div className="pricing-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
              <span>Subtotal</span>
              <span>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="pricing-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.8rem' }}>
              <span>Delivery Charges</span>
              <span className="free-tag" style={{ color: '#10b981', fontWeight: 700 }}>FREE</span>
            </div>
            <div className="pricing-row total-row-checkout" style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '1rem', borderTop: '1px dashed var(--border-color)', fontWeight: 800, fontSize: '1.2rem' }}>
              <span>Total Payable</span>
              <span>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/checkout')}
            className="btn-checkout-summary"
            style={{ marginTop: '1.5rem', width: '100%', padding: '0.9rem', borderRadius: '12px', fontWeight: 700, backgroundColor: 'var(--accent-primary)', color: '#ffffff' }}
          >
            Proceed to Checkout
          </button>
        </div>

      </div>
    </div>
  );
};

export default Cart;