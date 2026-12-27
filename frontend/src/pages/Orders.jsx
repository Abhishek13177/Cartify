import React, { useEffect, useState, useContext } from 'react';
import API from '../api/axios';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import OrdersSkeleton from '../components/OrdersSkeleton';
import { X } from 'lucide-react';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';

const InvoiceModal = ({ order, user, onClose }) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  let street = '';
  let city = '';
  let pincode = '';
  if (user?.address) {
    try {
      const parsed = JSON.parse(user.address);
      street = parsed.address || '';
      city = parsed.city || '';
      pincode = parsed.pincode || '';
    } catch (e) {
      street = user.address;
    }
  }

  const invoiceDate = new Date(order.created_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="invoice-modal-overlay" id="printable-invoice-area" onClick={onClose}>
      <div
        className="invoice-modal-card"
        style={{ position: 'relative' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Right Close Icon Button */}
        <button
          type="button"
          onClick={onClose}
          className="no-print"
          aria-label="Close invoice"
          style={{
            position: 'absolute',
            top: '1.15rem',
            right: '1.15rem',
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-primary)',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 5,
          }}
        >
          <X size={17} />
        </button>

        {/* Invoice Header */}
        <div className="invoice-header-content" style={{ paddingRight: '2.5rem' }}>
          <div className="invoice-brand">
            <span className="brand-logo" style={{ color: 'var(--accent-primary)' }}>✦ cartify®</span>
            <p className="brand-sub">Premium E-Commerce Experience</p>
          </div>
          <div className="invoice-meta">
            <h2>INVOICE</h2>
            <p><strong>Invoice No:</strong> #INV-{order.id}-{new Date(order.created_at).getFullYear()}</p>
            <p><strong>Date:</strong> {invoiceDate}</p>
            <p><strong>Order ID:</strong> #{order.id}</p>
          </div>
        </div>

        <hr className="invoice-divider" />

        {/* Bill To & Ship To */}
        <div className="invoice-addresses">
          <div className="address-block">
            <h4>Billed & Shipped To:</h4>
            <p className="address-name"><strong>{user?.name}</strong></p>
            <p>{street}</p>
            <p>{city} - {pincode}</p>
            <p>Phone: {user?.phone || 'N/A'}</p>
            <p>Email: {user?.email}</p>
          </div>
          <div className="payment-block">
            <h4>Payment Details:</h4>
            <p className="payment-method-badge">{order.stripe_payment_id?.endsWith('_debit') ? 'Debit Card' : 'Credit Card'}</p>
            <p><strong>Transaction ID:</strong></p>
            <p className="stripe-id">{order.stripe_payment_id || 'N/A'}</p>
            <p><strong>Status:</strong> <span className="status-completed">{order.status || 'Paid'}</span></p>
          </div>
        </div>

        {/* Invoice Items Table */}
        <table className="invoice-items-table">
          <thead>
            <tr>
              <th>Description</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Unit Price</th>
              <th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items?.map((item) => (
              <tr key={item.item_id}>
                <td>
                  <div className="invoice-item-desc">
                    <strong>{item.title || 'Product'}</strong>
                  </div>
                </td>
                <td className="text-right">{item.quantity}</td>
                <td className="text-right">
                  ₹{parseFloat(item.price_at_purchase).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="text-right">
                  ₹{(parseFloat(item.price_at_purchase) * item.quantity).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Invoice Totals */}
        <div className="invoice-totals">
          <div className="totals-row">
            <span>Subtotal:</span>
            <span>₹{parseFloat(order.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="totals-row">
            <span>Shipping:</span>
            <span className="free-tag">FREE</span>
          </div>
          <div className="totals-row grand-total">
            <span>Total Paid:</span>
            <span>₹{parseFloat(order.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>

        {/* Footer Note */}
        <div className="invoice-footer">
          <p>Thank you for shopping with Cartify! If you have any questions, please contact support@cartify.com.</p>
        </div>

        {/* Action Buttons */}
        <div className="invoice-actions no-print" style={{ display: 'flex', justifyContent: 'center' }}>
          <button onClick={handlePrint} className="btn-primary">
            Print / Save as PDF
          </button>
        </div>
      </div>
    </div>
  );
};

const Orders = () => {
  const { user } = useContext(AuthContext);
  const cacheKey = user?.id ? `cartify_orders_${user.id}` : null;

  const [orders, setOrders] = useState(() => {
    if (!cacheKey) return [];
    try {
      const cached = sessionStorage.getItem(cacheKey);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    if (!cacheKey) return true;
    try {
      return !sessionStorage.getItem(cacheKey);
    } catch {
      return true;
    }
  });
  const [activeTab, setActiveTab] = useState('All');
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [cancelSuccessOrder, setCancelSuccessOrder] = useState(null);
  const { addToCart } = useContext(CartContext) || {};
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await API.get('/orders/history');
        setOrders(res.data);
        if (cacheKey) {
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify(res.data));
          } catch {
            // Ignore storage quota errors
          }
        }
      } catch (err) {
        console.error('Error loading orders:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [cacheKey]);

  const confirmCancelOrder = async (orderId) => {
    try {
      await API.post(`/orders/${orderId}/cancel`);
      // Update order status in frontend state and cache
      setOrders(prev => {
        const updated = prev.map(o => o.id === orderId ? { ...o, status: 'Cancelled' } : o);
        if (cacheKey) {
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify(updated));
          } catch {
            // Ignore storage quota errors
          }
        }
        return updated;
      });
      setCancelSuccessOrder(orderId);
    } catch (err) {
      console.error("Failed to cancel order:", err);
      alert(getFriendlyErrorMessage(err, "We couldn't cancel your order right now. Please try again."));
    }
  };

  const handleBuyAgain = (order) => {
    if (order.items && order.items.length > 0) {
      order.items.forEach(item => {
        const product = {
          id: item.product_id,
          title: item.title,
          price: parseFloat(item.price_at_purchase),
          image_url: item.image_url
        };
        for (let i = 0; i < item.quantity; i++) {
          addToCart(product);
        }
      });
      navigate('/checkout');
    }
  };

  const isCancellable = (order) => {
    if (order.status?.toLowerCase() !== 'paid') return false;
    const orderTime = new Date(order.created_at).getTime();
    const twentyFourHoursMs = 24 * 60 * 60 * 1000;
    return Date.now() - orderTime < twentyFourHoursMs;
  };

  // Filter orders based on active tab
  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'All') return true;
    return o.status?.toLowerCase() === activeTab.toLowerCase();
  });

  const getStatusClass = (status) => {
    const s = status?.toLowerCase() || 'paid';
    if (s === 'paid' || s === 'completed' || s === 'delivered') return 'status-completed';
    if (s === 'pending') return 'status-pending';
    if (s === 'cancelled') return 'status-cancelled';
    return '';
  };

  return (
    <div className="main-content" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      <div className="order-history-wrapper ambient-glass-card ambient-glass-page-content">
        <div style={{ marginBottom: '1.5rem' }}>
          <Link to="/" className="btn-secondary-link" style={{ paddingLeft: 0, fontWeight: 700 }}>
            ← Back to Shopping
          </Link>
        </div>
        <h1 className="order-history-title" style={{ marginTop: 0 }}>Order History</h1>

        {/* Tab Filters */}
        <div className="order-tabs-container">
          <button
            onClick={() => setActiveTab('All')}
            className={`order-tab-btn ${activeTab === 'All' ? 'active' : ''}`}
          >
            All Order ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('Paid')}
            className={`order-tab-btn ${activeTab === 'Paid' ? 'active' : ''}`}
          >
            Paid ({orders.filter(o => o.status?.toLowerCase() === 'paid').length})
          </button>

          <button
            onClick={() => setActiveTab('Cancelled')}
            className={`order-tab-btn ${activeTab === 'Cancelled' ? 'active' : ''}`}
          >
            Cancelled ({orders.filter(o => o.status?.toLowerCase() === 'cancelled').length})
          </button>
        </div>

        {loading ? (
          <OrdersSkeleton rows={5} />
        ) : filteredOrders.length === 0 ? (
          <div className="empty-state">No orders found for this category.</div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="order-table-responsive desktop-only-table">
              <table className="order-history-table">
                <thead>
                  <tr>
                    <th>Id</th>
                    <th>Product Name</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Total</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => {
                    const mainItem = o.items?.[0] || {};
                    const extraItemsCount = o.items ? o.items.length - 1 : 0;
                    
                    return (
                      <tr key={o.id}>
                        <td className="order-id-col">#{o.id}</td>
                        <td>
                          <div className="order-product-cell">
                            <img
                              src={mainItem.image_url || 'https://via.placeholder.com/40'}
                              alt={mainItem.title || 'Product'}
                              className="order-product-img"
                            />
                            <div>
                              <span className="order-product-title">
                                {mainItem.title || 'Unknown Product'}
                              </span>
                              {extraItemsCount > 0 && (
                                <span className="order-product-extra">
                                  (+ {extraItemsCount} more item{extraItemsCount > 1 ? 's' : ''})
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="order-payment-col">{o.stripe_payment_id?.endsWith('_debit') ? 'Debit Card' : 'Credit Card'}</td>
                        <td>
                          <span className={`order-status-badge ${getStatusClass(o.status)}`}>
                            {o.status || 'Paid'}
                          </span>
                        </td>
                        <td className="order-total-col">
                          ₹{parseFloat(o.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td>
                          <button
                            onClick={() => setSelectedInvoiceOrder(o)}
                            className="btn-view-product"
                            style={{ marginRight: '1rem', border: 'none', background: 'none', cursor: 'pointer' }}
                          >
                            View Invoice
                          </button>
                          <button
                            onClick={() => handleBuyAgain(o)}
                            className="btn-view-product"
                            style={{ marginRight: '1rem', border: 'none', background: 'none', cursor: 'pointer' }}
                          >
                            Buy Again
                          </button>
                          {o.status?.toLowerCase() === 'paid' && (
                            isCancellable(o) ? (
                              <button
                                onClick={() => setOrderToCancel(o.id)}
                                className="btn-view-product"
                                style={{ color: '#ef4444', border: 'none', background: 'none', cursor: 'pointer' }}
                              >
                                Cancel Order
                              </button>
                            ) : (
                              <button
                                disabled
                                className="btn-view-product"
                                style={{ color: '#94a3b8', border: 'none', background: 'none', cursor: 'not-allowed', opacity: 0.5 }}
                                title="This order cannot be cancelled as it is past the 24-hour mark."
                              >
                                Cancel Order
                              </button>
                            )
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="order-mobile-list">
              {filteredOrders.map((o) => {
                const mainItem = o.items?.[0] || {};
                const extraItemsCount = o.items ? o.items.length - 1 : 0;
                const formattedDate = new Date(o.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                });

                return (
                  <div key={o.id} className="order-mobile-card">
                    <div className="order-card-header">
                      <span className="order-card-id">Order #{o.id}</span>
                      <span className="order-card-date">{formattedDate}</span>
                    </div>

                    <div className="order-card-body">
                      <div className="order-card-img-wrapper">
                        <img
                          src={mainItem.image_url || 'https://via.placeholder.com/60'}
                          alt={mainItem.title || 'Product'}
                          className="order-card-img"
                        />
                      </div>
                      <div className="order-card-info">
                        <h4 className="order-card-title">{mainItem.title || 'Product'}</h4>
                        {extraItemsCount > 0 && (
                          <span className="order-card-extra">
                            + {extraItemsCount} more item{extraItemsCount > 1 ? 's' : ''}
                          </span>
                        )}
                        <span className="order-card-price">
                          ₹{parseFloat(o.total_amount).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>
                      </div>
                    </div>

                    <div className="order-card-footer">
                      <div className="order-card-meta">
                        <span className="order-card-payment">{o.stripe_payment_id?.endsWith('_debit') ? 'Debit Card' : 'Credit Card'}</span>
                        <span className={`order-status-badge ${getStatusClass(o.status)}`}>
                          {o.status || 'Paid'}
                        </span>
                      </div>
                      <div className="order-card-actions">
                        <button onClick={() => setSelectedInvoiceOrder(o)} className="order-card-btn">
                          Invoice
                        </button>
                        <button onClick={() => handleBuyAgain(o)} className="order-card-btn">
                          Buy Again
                        </button>
                        {o.status?.toLowerCase() === 'paid' && (
                          isCancellable(o) ? (
                            <button
                              onClick={() => setOrderToCancel(o.id)}
                              className="order-card-btn cancel"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              disabled
                              className="order-card-btn disabled"
                              title="This order cannot be cancelled as it is past the 24-hour mark."
                            >
                              Cancel
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {selectedInvoiceOrder && (
        <InvoiceModal
          order={selectedInvoiceOrder}
          user={user}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}

      {orderToCancel && (
        <div className="invoice-modal-overlay" style={{ animation: 'fadeIn 0.2s ease', zIndex: 1100 }}>
          <div className="cancel-confirm-card">
            <h3 className="cancel-modal-title">Cancel Order</h3>
            <p className="cancel-modal-desc">
              Are you sure you want to cancel order #{orderToCancel}? This will instantly refund your payment via Stripe. This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', width: '100%' }}>
              <button 
                className="cancel-btn-yes" 
                onClick={() => {
                  confirmCancelOrder(orderToCancel);
                  setOrderToCancel(null);
                }}
              >
                Yes, Cancel
              </button>
              <button 
                className="cancel-btn-keep" 
                onClick={() => setOrderToCancel(null)}
              >
                Keep Order
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelSuccessOrder && (
        <div className="invoice-modal-overlay" style={{ animation: 'fadeIn 0.2s ease', zIndex: 1100 }}>
          <div className="cancel-confirm-card">
            <div className="success-animation" style={{ margin: '0.5rem auto 1.5rem' }}>
              <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                <circle className="checkmark__circle" cx="26" cy="26" r="25" fill="none" style={{ stroke: '#10b981' }} />
                <path className="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8" style={{ stroke: '#10b981' }} />
              </svg>
            </div>
            <h3 className="cancel-modal-title" style={{ color: '#10b981' }}>Refund Processed</h3>
            <p className="cancel-modal-desc">
              Order #{cancelSuccessOrder} has been cancelled. A full refund has been credited back to your Stripe account.
            </p>
            <button 
              className="nav-btn-capsule" 
              onClick={() => setCancelSuccessOrder(null)}
              style={{ width: '100%', justifyContent: 'center', border: 'none' }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;