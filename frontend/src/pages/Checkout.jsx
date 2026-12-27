import React, { useContext, useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axios';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

const CheckoutForm = ({ setOrderSuccess, setCompletedOrder }) => {
  const { cart, totalAmount, clearCart } = useContext(CartContext);
  const { theme } = useContext(ThemeContext);
  const { user, updateUserContext } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const stripe = useStripe();
  const elements = useElements();
  const isSubmitting = useRef(false);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch full profile details (email, address, phone) if only minimal cache is hydrated
  useEffect(() => {
    if (user && !user.email) {
      API.get('/auth/me')
        .then((res) => {
          const fresh = res.data.user || res.data;
          if (fresh) updateUserContext(fresh);
        })
        .catch(() => {});
    }
  }, [user, updateUserContext]);

  useEffect(() => {
    if (user) {
      if (user.address) {
        try {
          const parsed = JSON.parse(user.address);
          if (Array.isArray(parsed)) {
            setAddresses(parsed);
            if (parsed.length > 0) {
              setSelectedAddressId(parsed[0].id);
            }
          } else if (parsed && typeof parsed === 'object') {
            const legacyAddr = {
              id: 'addr_legacy',
              name: user.name || '',
              address: parsed.address || '',
              city: parsed.city || '',
              pincode: parsed.pincode || '',
              phone: user.phone || '',
            };
            setAddresses([legacyAddr]);
            setSelectedAddressId('addr_legacy');
          }
        } catch (e) {
          const legacyAddr = {
            id: 'addr_legacy',
            name: user.name || '',
            address: user.address,
            city: '',
            pincode: '',
            phone: user.phone || '',
          };
          setAddresses([legacyAddr]);
          setSelectedAddressId('addr_legacy');
        }
      } else {
        setAddresses([]);
      }
    }
  }, [user]);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (isSubmitting.current) return;

    setErrorMessage('');

    if (!stripe || !elements) {
      setErrorMessage('Payment form is still loading. Please wait a second and try again.');
      return;
    }

    const selectedAddr = addresses.find(a => a.id === selectedAddressId);
    if (!selectedAddr) {
      setErrorMessage('Please select a shipping address.');
      return;
    }

    const cartItems = cart.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
    }));

    try {
      isSubmitting.current = true;
      setLoading(true);

      // 1. Create PaymentIntent on the backend (total computed strictly server-side)
      const intentRes = await API.post('/orders/create-payment-intent', { cartItems });
      const { clientSecret, totalAmount: calculatedTotal } = intentRes.data;

      const cardElement = elements.getElement(CardElement);

      // 2. Create PaymentMethod to inspect the card type (funding: credit/debit)
      const { paymentMethod, error: pmError } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
        billing_details: {
          name: selectedAddr.name,
          phone: selectedAddr.phone,
          address: {
            line1: selectedAddr.address,
            city: selectedAddr.city,
            postal_code: selectedAddr.pincode,
          }
        }
      });

      if (pmError) {
        throw new Error(pmError.message);
      }

      // 3. Confirm the payment with the PaymentMethod ID
      const { paymentIntent, error: paymentError } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethod.id
      });

      if (paymentError) {
        throw new Error(paymentError.message);
      }

      // Append funding type (credit or debit) to the payment ID to avoid schema changes
      const fundingType = paymentMethod?.card?.funding || 'credit';
      const stripePaymentId = `${paymentIntent.id}_${fundingType}`;

      // 4. Finalize order in the database (backend verifies Stripe PaymentIntent & recalculates total)
      const finalizeRes = await API.post('/orders/finalize', {
        cartItems,
        stripePaymentId,
      });

      setCompletedOrder({
        id: finalizeRes.data.orderId,
        total: calculatedTotal || totalAmount,
        itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
        deliveringTo: `${selectedAddr.name} (${selectedAddr.city})`,
      });

      try {
        sessionStorage.removeItem('cartify_products');
      } catch {
        // Ignore storage errors
      }
      clearCart();
      setOrderSuccess(true);
    } catch (err) {
      console.error('Order error:', err.response?.data || err.message);
      setErrorMessage(
        getFriendlyErrorMessage(err, "We couldn't complete your order right now. Please try again.")
      );
    } finally {
      isSubmitting.current = false;
      setLoading(false);
    }
  };

  const [domDark, setDomDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const sync = () => setDomDark(document.documentElement.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const isDark = theme === 'dark' || domDark;
  const textColor = isDark ? '#ffffff' : '#0b2229';
  const placeholderColor = isDark ? '#9ec1ca' : '#6e8d97';
  const iconClr = isDark ? '#67c4d6' : '#2d7d90';

  const cardElementOptions = {
    hidePostalCode: true,
    style: {
      base: {
        fontSize: '16px',
        fontWeight: '500',
        color: textColor,
        iconColor: iconClr,
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        '::placeholder': {
          color: placeholderColor,
        },
        ':-webkit-autofill': {
          color: textColor,
        },
      },
      complete: {
        color: textColor,
        iconColor: iconClr,
      },
      empty: {
        color: textColor,
        iconColor: iconClr,
      },
      invalid: {
        color: '#fb7185',
        iconColor: '#fb7185',
      },
    },
    disableLink: true,
  };

  // Force live update inside Stripe iframe when theme changes
  useEffect(() => {
    const cardEl = elements?.getElement(CardElement);
    if (cardEl && typeof cardEl.update === 'function') {
      cardEl.update(cardElementOptions);
    }
  }, [isDark, elements]);

  const hasAddresses = addresses.length > 0;

  return (
    <div className="main-content">
      <form onSubmit={handlePlaceOrder} className="checkout-wrapper">

        <div className="checkout-left-section">
          <h1 className="checkout-header-title">Shipping & Delivery</h1>

          <div className="checkout-form">
            {hasAddresses ? (
              <div>
                <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Select Shipping Address</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem', marginBottom: '1rem' }}>
                  {addresses.map((addr) => {
                    const isSelected = addr.id === selectedAddressId;
                    return (
                      <div
                        key={addr.id}
                        className={`selectable-address-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          setErrorMessage('');
                        }}
                      >
                        <div className="address-details">
                          <p><strong>{addr.name}</strong></p>
                          <p>{addr.address}</p>
                          <p>{addr.city} - {addr.pincode}</p>
                          <p>Phone: {addr.phone}</p>
                        </div>
                        <div className="selection-indicator">
                          {isSelected ? '✓ Selected' : 'Select'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="no-address-card">
                <h3>No Shipping Address Found</h3>
                <p className="no-address-warning">
                  You must save a permanent shipping address in your profile to complete checkout.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="btn-manage-address"
              style={{ display: 'block', margin: '1rem 0' }}
            >
              Edit or Add New Address in Profile
            </button>

            {hasAddresses && (
              <div className="form-group-custom">
                <label>Card Information *</label>
                <div className="stripe-card-input-wrapper">
                  <CardElement
                    key={isDark ? 'stripe-dark' : 'stripe-light'}
                    options={cardElementOptions}
                    onChange={() => setErrorMessage('')}
                  />
                </div>
                {errorMessage && (
                  <div className="checkout-error-banner">
                    {errorMessage}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="checkout-right-section">
          <h2 className="summary-title">Order Summary</h2>

          <div className="checkout-items-list">
            {cart.map((item) => (
              <div key={item.id} className="checkout-item-row">
                <div className="checkout-item-info">
                  <div className="checkout-item-img-wrapper">
                    <img
                      src={item.image_url || 'https://via.placeholder.com/60'}
                      alt={item.title}
                      className="checkout-item-img"
                    />
                  </div>
                  <div>
                    <span className="checkout-item-title">{item.title}</span>
                    <span className="checkout-item-qty">Qty: {item.quantity}</span>
                  </div>
                </div>

                <div className="checkout-item-price">
                  ₹{(parseFloat(item.price) * item.quantity).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          <div className="checkout-pricing-breakdown">
            <div className="pricing-row">
              <span>Subtotal</span>
              <span>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="pricing-row">
              <span>Delivery Charges</span>
              <span className="free-tag">FREE</span>
            </div>
            <div className="pricing-row total-row-checkout">
              <span>Total Payable</span>
              <span>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div
            title={!hasAddresses ? "Add address to confirm order" : ""}
            style={{ width: '100%' }}
          >
            <button
              type="submit"
              disabled={loading || !hasAddresses}
              className="btn-confirm-order"
              style={!hasAddresses ? { opacity: 0.6, cursor: 'not-allowed', pointerEvents: 'none' } : {}}
            >
              {loading ? 'Processing Payment...' : 'Confirm Order'}
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};

const Checkout = () => {
  const { cart } = useContext(CartContext);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const navigate = useNavigate();

  if (orderSuccess) {
    return (
      <div className="main-content" style={{ position: 'relative' }}>
        <AmbientGlassBackdrop />
        <div className="order-success-card ambient-glass-card ambient-glass-page-content">
          <div className="success-animation">
            <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
              <circle className="checkmark__circle" cx="26" cy="26" r="25" fill="none" />
              <path className="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
            </svg>
          </div>

          <h1 className="success-title">Order Placed Successfully! 🎉</h1>
          <p className="success-subtitle">
            Your payment was processed and stock inventory has been reserved.
          </p>

          <div className="success-order-details">
            <div className="success-detail-row">
              <span>Order ID</span>
              <strong>#{completedOrder?.id}</strong>
            </div>
            <div className="success-detail-row">
              <span>Total Paid</span>
              <strong className="success-price">
                ₹{completedOrder?.total.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="success-detail-row">
              <span>Items Purchased</span>
              <strong>
                {completedOrder?.itemCount} {completedOrder?.itemCount === 1 ? 'item' : 'items'}
              </strong>
            </div>
            <div className="success-detail-row">
              <span>Delivering To</span>
              <strong>{completedOrder?.deliveringTo}</strong>
            </div>
          </div>

          <div className="success-actions">
            <button
              onClick={() => navigate('/orders')}
              className="btn-primary"
            >
              View Order History
            </button>
            <Link to="/" className="btn-secondary-link">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="main-content" style={{ position: 'relative' }}>
        <AmbientGlassBackdrop />
        <div className="empty-cart-state ambient-glass-card ambient-glass-page-content">
          <h2>Your Shopping Cart is Empty</h2>
          <p>Add products to your cart before proceeding to checkout.</p>
          <Link to="/" className="btn-shop-now">
            Return to Store
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm
        setOrderSuccess={setOrderSuccess}
        setCompletedOrder={setCompletedOrder}
      />
    </Elements>
  );
};

export default Checkout;