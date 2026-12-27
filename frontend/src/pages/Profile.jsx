import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import API from '../api/axios';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';

const Profile = () => {
  const { user, updateUserContext } = useContext(AuthContext);
  const { cart } = useContext(CartContext);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  
  const [addresses, setAddresses] = useState([]);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [formAddress, setFormAddress] = useState({
    name: '',
    address: '',
    city: '',
    pincode: '',
    phone: '',
  });

  useEffect(() => {
    // Always fetch authoritative profile fields (email, address, phone) from backend when missing
    if (user && user.email === undefined) {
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
          } else if (parsed && typeof parsed === 'object') {
            // single legacy address object
            setAddresses([{
              id: 'addr_legacy',
              name: user.name || '',
              address: parsed.address || '',
              city: parsed.city || '',
              pincode: parsed.pincode || '',
              phone: user.phone || '',
            }]);
          }
        } catch (e) {
          // single legacy plain text address string
          setAddresses([{
            id: 'addr_legacy',
            name: user.name || '',
            address: user.address,
            city: '',
            pincode: '',
            phone: user.phone || '',
          }]);
        }
      } else {
        setAddresses([]);
      }
    }
  }, [user]);

  const saveAddressesToDB = async (updatedList) => {
    try {
      setLoading(true);
      const res = await API.put('/auth/profile', {
        address: JSON.stringify(updatedList)
      });
      updateUserContext(res.data.user);
    } catch (err) {
      console.error('Failed to save addresses:', err);
      alert('Failed to save address changes to profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormAddress({ ...formAddress, [e.target.name]: e.target.value });
  };

  const handleAddAddressClick = () => {
    setEditingAddressId(null);
    setFormAddress({
      name: user?.name || '',
      address: '',
      city: '',
      pincode: '',
      phone: user?.phone || '',
    });
    setShowForm(true);
  };

  const handleEditClick = (addr) => {
    setEditingAddressId(addr.id);
    setFormAddress({
      name: addr.name || '',
      address: addr.address || '',
      city: addr.city || '',
      pincode: addr.pincode || '',
      phone: addr.phone || '',
    });
    setShowForm(true);
  };

  const handleDeleteClick = (id) => {
    setAddressToDelete(id);
  };

  const confirmDeleteAddress = async () => {
    if (addressToDelete) {
      const updated = addresses.filter(a => a.id !== addressToDelete);
      setAddresses(updated);
      setAddressToDelete(null);
      await saveAddressesToDB(updated);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();

    if (!/^\d{10}$/.test(formAddress.phone.trim())) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!/^\d{6}$/.test(formAddress.pincode.trim())) {
      alert('Please enter a valid 6-digit PIN code.');
      return;
    }

    let updated;
    if (editingAddressId) {
      updated = addresses.map(a => a.id === editingAddressId ? { ...formAddress, id: editingAddressId } : a);
    } else {
      updated = [...addresses, { ...formAddress, id: 'addr_' + Date.now() }];
    }

    setAddresses(updated);
    setShowForm(false);
    await saveAddressesToDB(updated);

    if (cart.length > 0) {
      navigate('/checkout');
    }
  };

  const isCompactProfile = !showForm && addresses.length <= 1;

  return (
    <div className="main-content" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      <div
        className="profile-container ambient-glass-page-content"
        style={{ maxWidth: isCompactProfile ? '680px' : '800px', margin: '0 auto' }}
      >
        <div
          className="order-history-wrapper ambient-glass-card"
          style={isCompactProfile ? { padding: '1.6rem 2rem', margin: '0.5rem auto' } : undefined}
        >
          <div style={{ marginBottom: isCompactProfile ? '0.85rem' : '1.5rem' }}>
            <Link to="/" className="btn-secondary-link" style={{ paddingLeft: 0, fontWeight: 700 }}>
              ← Back to Shopping
            </Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isCompactProfile ? '1.15rem' : '2rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h1 className="order-history-title" style={{ margin: 0, fontSize: isCompactProfile ? '1.65rem' : undefined }}>
              My Profile & Addresses
            </h1>
            {!showForm && (
              <button onClick={handleAddAddressClick} className="add-cart-btn" style={{ padding: '0.55rem 1.15rem', fontSize: '0.88rem' }}>
                + Add New Address
              </button>
            )}
          </div>

          <div style={{ marginBottom: isCompactProfile ? '1.15rem' : '2rem', display: isCompactProfile ? 'flex' : 'block', gap: '2rem', flexWrap: 'wrap' }}>
            {isCompactProfile ? (
              <>
                <p style={{ margin: 0 }}><strong>Name:</strong> {user?.name}</p>
                <p style={{ margin: 0 }}><strong>Email:</strong> {user?.email}</p>
              </>
            ) : (
              <>
                <h3 style={{ marginBottom: '0.5rem' }}>Personal Info</h3>
                <p><strong>Name:</strong> {user?.name}</p>
                <p><strong>Email:</strong> {user?.email}</p>
              </>
            )}
          </div>

          {showForm ? (
            <div style={{ maxWidth: '600px', margin: '1.5rem 0' }}>
              <form onSubmit={handleFormSubmit} style={{ 
                background: 'var(--bg-surface, #ffffff)', 
                border: '1px solid var(--border-color, #e5e7eb)', 
                borderRadius: '12px',
                padding: '2rem',
                boxShadow: 'var(--shadow-md, 0 4px 6px -1px rgba(0, 0, 0, 0.1))'
              }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, textAlign: 'left', marginBottom: '1.5rem', color: 'var(--text-primary)' }}>
                  {editingAddressId ? 'Edit Address' : 'Add New Address'}
                </h3>
                
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formAddress.name}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Street Address *</label>
                  <input
                    type="text"
                    name="address"
                    required
                    placeholder="House No, Building, Street Area"
                    value={formAddress.address}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
                  <div>
                    <label className="form-label">City *</label>
                    <input
                      type="text"
                      name="city"
                      required
                      placeholder="City"
                      value={formAddress.city}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Pincode *</label>
                    <input
                      type="text"
                      name="pincode"
                      required
                      maxLength={6}
                      placeholder="6-digit Pincode"
                      value={formAddress.pincode}
                      onChange={handleInputChange}
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={formAddress.phone}
                    onChange={handleInputChange}
                    className="form-input"
                  />
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                  <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1 }}>
                    {loading ? 'Saving...' : editingAddressId ? 'Update Address' : 'Save Address'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setShowForm(false)} 
                    style={{ 
                      margin: 0, 
                      padding: '0.75rem 1.5rem', 
                      backgroundColor: 'var(--bg-primary)', 
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md, 8px)',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div>
              <h3 style={{ marginBottom: '1rem' }}>Saved Shipping Addresses</h3>
              {addresses.length === 0 ? (
                <div className="empty-state" style={{ padding: '2rem 1rem', border: '1px dashed var(--border-color)', borderRadius: '12px' }}>
                  No saved addresses found. Click "+ Add New Address" above to save one.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
                  {addresses.map((addr) => (
                    <div key={addr.id} className="saved-address-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div className="address-details">
                        <p><strong>{addr.name}</strong></p>
                        <p>{addr.address}</p>
                        <p>{addr.city} - {addr.pincode}</p>
                        <p>Phone: {addr.phone}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.8rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem' }}>
                        <button onClick={() => handleEditClick(addr)} className="btn-manage-address" style={{ margin: 0, padding: '0.4rem 0.8rem', backgroundColor: '#4f46e5' }}>
                          Edit
                        </button>
                        <button onClick={() => handleDeleteClick(addr.id)} className="btn-manage-address" style={{ margin: 0, padding: '0.4rem 0.8rem', backgroundColor: '#ef4444' }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {cart.length > 0 && !showForm && (
            <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => navigate('/checkout')} className="btn-primary" style={{ width: 'auto', padding: '0.75rem 2rem' }}>
                Return to Checkout
              </button>
            </div>
          )}
        </div>
      </div>

      {addressToDelete && (
        <div className="invoice-modal-overlay" style={{ animation: 'fadeIn 0.2s ease', zIndex: 1100 }}>
          <div className="cancel-confirm-card">
            <h3 className="cancel-modal-title">Delete Address</h3>
            <p className="cancel-modal-desc">
              Are you sure you want to delete this address? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', width: '100%' }}>
              <button 
                className="cancel-btn-yes" 
                onClick={confirmDeleteAddress}
              >
                Yes, Delete
              </button>
              <button 
                className="cancel-btn-keep" 
                onClick={() => setAddressToDelete(null)}
              >
                Keep Address
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
