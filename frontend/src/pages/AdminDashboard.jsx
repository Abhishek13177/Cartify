import React, { useEffect, useState } from 'react';
import API from '../api/axios';
import Loader from '../components/Loader';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import { BarChart2, Package, Plus, Users, Star, Loader2 } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ totalProducts: 0, totalOrders: 0, totalUsers: 0 });
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');

  // Loading states
  const [statsLoading, setStatsLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [savingProductId, setSavingProductId] = useState(null);

  // Forms state
  const [newProduct, setNewProduct] = useState({
    title: '',
    description: '',
    category: '',
    price: '',
    inventory: '',
    image_url: ''
  });
  const [productSuccess, setProductSuccess] = useState('');
  const [productError, setProductError] = useState('');

  // Product editing state variables
  const [editingProductId, setEditingProductId] = useState(null);
  const [editProductData, setEditProductData] = useState({
    title: '',
    description: '',
    category: '',
    price: '',
    inventory: '',
    image_url: ''
  });

  // User editing state
  const [editingUserId, setEditingUserId] = useState(null);
  const [editUserData, setEditUserData] = useState({
    name: '',
    email: '',
    address: '',
    phone: ''
  });
  const [userError, setUserError] = useState('');
  const [userSuccess, setUserSuccess] = useState('');
  const [userToDelete, setUserToDelete] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'products') {
      fetchProducts();
    } else if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const res = await API.get('/products/admin/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      const res = await API.get('/products');
      setProducts(res.data);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const res = await API.get('/products/admin/users');
      setUsers(res.data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setUsersLoading(false);
    }
  };

  // Add Product handler
  const handleAddProduct = async (e) => {
    e.preventDefault();
    setProductError('');
    setProductSuccess('');
    try {
      await API.post('/products/admin/add', {
        ...newProduct,
        price: parseFloat(newProduct.price),
        inventory: parseInt(newProduct.inventory)
      });
      try {
        sessionStorage.removeItem('cartify_products');
      } catch {}
      setProductSuccess('Product added successfully!');
      setNewProduct({
        title: '',
        description: '',
        category: '',
        price: '',
        inventory: '',
        image_url: ''
      });
      fetchStats();
    } catch (err) {
      setProductError(getFriendlyErrorMessage(err, "We couldn't add this product. Please check the details and try again."));
    }
  };

  // Delete Product handler
  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await API.delete(`/products/admin/product/${id}`);
      try {
        sessionStorage.removeItem('cartify_products');
      } catch {}
      setProducts(products.filter(p => p.id !== id));
      fetchStats();
    } catch (err) {
      alert(getFriendlyErrorMessage(err, "We couldn't delete this product right now. Please try again."));
    }
  };

  // Start Edit Product details
  const startEditProduct = (prod) => {
    setEditingProductId(prod.id);
    setEditProductData({
      title: prod.title || '',
      description: prod.description || '',
      category: prod.category || '',
      price: prod.price || '',
      inventory: prod.inventory || '',
      image_url: prod.image_url || ''
    });
  };

  // Submit Edited Product details
  const handleEditProductSubmit = async (e, id) => {
    e.preventDefault();
    setProductError('');
    setProductSuccess('');
    setSavingProductId(id);
    try {
      // Execute PUT request to backend update endpoint
      const res = await API.put(`/products/admin/product/${id}`, {
        ...editProductData,
        price: parseFloat(editProductData.price),
        inventory: parseInt(editProductData.inventory)
      });
      // Replace product in active list with updated database record
      setProducts(products.map(p => p.id === id ? res.data.product : p));
      try {
        sessionStorage.removeItem('cartify_products');
      } catch {}
      setEditingProductId(null);
      setProductSuccess('Product details updated successfully.');
      fetchStats();
    } catch (err) {
      setProductError(getFriendlyErrorMessage(err, "We couldn't update this product. Please try again."));
    } finally {
      setSavingProductId(null);
    }
  };

  // Delete User handler
  const handleDeleteUser = (id) => {
    setUserToDelete(id);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setUserError('');
      setUserSuccess('');
      await API.delete(`/products/admin/user/${userToDelete}`);
      setUsers(users.filter(u => u.id !== userToDelete));
      setUserSuccess('User account removed successfully.');
      setUserToDelete(null);
      fetchStats();
    } catch (err) {
      setUserError('Failed to delete user');
      setUserToDelete(null);
    }
  };

  // Edit User initiation
  const startEditUser = (user) => {
    setEditingUserId(user.id);
    
    let parsedAddress = user.address || '';
    let parsedPhone = user.phone || '';
    
    if (user.address) {
      try {
        const parsed = JSON.parse(user.address);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const firstAddr = parsed[0];
          parsedAddress = `${firstAddr.address}, ${firstAddr.city} - ${firstAddr.pincode}`;
          if (!parsedPhone && firstAddr.phone) {
            parsedPhone = firstAddr.phone;
          }
        } else if (parsed && typeof parsed === 'object') {
          parsedAddress = `${parsed.address || ''}, ${parsed.city || ''} - ${parsed.pincode || ''}`;
          if (!parsedPhone && parsed.phone) {
            parsedPhone = parsed.phone;
          }
        }
      } catch (e) {
        // Not JSON
      }
    }

    setEditUserData({
      name: user.name || '',
      email: user.email || '',
      address: parsedAddress,
      phone: parsedPhone
    });
  };

  // Submit Edited User
  const handleEditUserSubmit = async (e, id) => {
    e.preventDefault();
    setUserError('');
    setUserSuccess('');
    try {
      const res = await API.put(`/products/admin/user/${id}`, editUserData);
      setUsers(users.map(u => u.id === id ? res.data.user : u));
      setEditingUserId(null);
      setUserSuccess('User profile updated successfully.');
    } catch (err) {
      setUserError(getFriendlyErrorMessage(err, "We couldn't update this user. Please try again."));
    }
  };

  return (
    <div className="main-content">
      <div className="admin-header">
        <h1 className="page-title">Admin Control Center</h1>
        <p className="admin-subtitle">Manage products, users, and tracking analytics</p>
      </div>

      {/* Admin Tabs */}
      <div className="admin-tabs">
        <button
          onClick={() => setActiveTab('overview')}
          className={`admin-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <BarChart2 size={16} /> Overview
        </button>
        <button
          onClick={() => setActiveTab('products')}
          className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Package size={16} /> Products Inventory
        </button>
        <button
          onClick={() => setActiveTab('add-product')}
          className={`admin-tab-btn ${activeTab === 'add-product' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={16} /> Add Product
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`admin-tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Users size={16} /> Manage Users
        </button>
      </div>

      {/* TAB CONTENTS */}
      <div className="admin-tab-body">

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="overview-section">
            {statsLoading ? (
              <Loader text="Loading Analytics" />
            ) : (
              <div className="stats-grid">
                <div className="stat-card primary">
                  <h3>Total Products</h3>
                  <p className="stat-number">{stats.totalProducts}</p>
                </div>
                <div className="stat-card success">
                  <h3>Total Orders</h3>
                  <p className="stat-number">{stats.totalOrders}</p>
                </div>
                <div className="stat-card info">
                  <h3>Total Registered Users</h3>
                  <p className="stat-number">{stats.totalUsers}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS REGISTRY TAB */}
        {activeTab === 'products' && (
          <div className="registry-section">
            <h2 className="section-title">Products Inventory</h2>

            {/* Banner feedbacks for catalog updates */}
            {productSuccess && <div className="admin-success-banner">{productSuccess}</div>}
            {productError && <div className="auth-error">{productError}</div>}

            {productsLoading ? (
              <Loader text="Loading Inventory" />
            ) : products.length === 0 ? (
              <div className="empty-state">No products found in catalog.</div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Product Title</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Rating</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => {
                      // Render grid edit form if editing this product ID
                      if (editingProductId === p.id) {
                        return (
                          <tr key={p.id}>
                            <td colSpan={7}>
                              <form onSubmit={(e) => handleEditProductSubmit(e, p.id)} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '1rem', padding: '1.2rem', border: '1px solid var(--accent-primary)', borderRadius: '12px', background: 'rgba(255,158,0,0.03)', margin: '0.5rem 0' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Image URL</label>
                                  <input
                                    type="text"
                                    value={editProductData.image_url}
                                    onChange={(e) => setEditProductData({ ...editProductData, image_url: e.target.value })}
                                    className="form-input compact-input"
                                  />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Title</label>
                                  <input
                                    type="text"
                                    required
                                    value={editProductData.title}
                                    onChange={(e) => setEditProductData({ ...editProductData, title: e.target.value })}
                                    className="form-input compact-input"
                                  />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Category</label>
                                  <input
                                    type="text"
                                    required
                                    value={editProductData.category}
                                    onChange={(e) => setEditProductData({ ...editProductData, category: e.target.value })}
                                    className="form-input compact-input"
                                  />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Price (₹)</label>
                                  <input
                                    type="number"
                                    required
                                    min="0"
                                    step="0.01"
                                    value={editProductData.price}
                                    onChange={(e) => setEditProductData({ ...editProductData, price: e.target.value })}
                                    className="form-input compact-input"
                                  />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Stock</label>
                                  <input
                                    type="number"
                                    required
                                    min="0"
                                    value={editProductData.inventory}
                                    onChange={(e) => setEditProductData({ ...editProductData, inventory: e.target.value })}
                                    className="form-input compact-input"
                                  />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', gridColumn: 'span 2' }}>
                                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Description</label>
                                  <input
                                    type="text"
                                    required
                                    value={editProductData.description}
                                    onChange={(e) => setEditProductData({ ...editProductData, description: e.target.value })}
                                    className="form-input compact-input"
                                  />
                                </div>
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                                  <button
                                    type="submit"
                                    disabled={savingProductId === p.id}
                                    className="admin-btn-save"
                                    style={{
                                      flex: 1,
                                      padding: '0.65rem',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: '6px',
                                      opacity: savingProductId === p.id ? 0.75 : 1,
                                      cursor: savingProductId === p.id ? 'not-allowed' : 'pointer',
                                    }}
                                  >
                                    {savingProductId === p.id ? (
                                      <>
                                        <Loader2 size={14} className="animate-spin" />
                                        Saving...
                                      </>
                                    ) : (
                                      'Save'
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingProductId === p.id}
                                    onClick={() => setEditingProductId(null)}
                                    className="admin-btn-cancel"
                                    style={{ flex: 1, padding: '0.65rem' }}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </form>
                            </td>
                          </tr>
                        );
                      }

                      // Otherwise render static spreadsheet row
                      return (
                        <tr key={p.id}>
                          <td>
                            <img
                              src={p.image_url || 'https://via.placeholder.com/50'}
                              alt={p.title}
                              className="admin-table-thumb"
                            />
                          </td>
                          <td className="admin-table-bold">{p.title}</td>
                          <td><span className="admin-table-badge">{p.category}</span></td>
                          <td>₹{parseFloat(p.price).toLocaleString('en-IN')}</td>
                          <td>{p.inventory}</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <Star size={14} fill="#ffc107" color="#ffc107" />
                              {p.average_rating ? parseFloat(p.average_rating).toFixed(1) : '0.0'}
                            </span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginLeft: '4px' }}>
                              ({p.review_count})
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <button
                                onClick={() => startEditProduct(p)}
                                className="admin-btn-edit"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p.id)}
                                className="admin-btn-delete"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ADD PRODUCT TAB */}
        {activeTab === 'add-product' && (
          <div className="add-product-section" style={{ 
            maxWidth: '600px', 
            margin: '0 auto', 
            padding: '2rem',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            boxShadow: 'var(--shadow-md)'
          }}>
            <h2 className="section-title" style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--text-primary)' }}>Add New Product</h2>

            {productSuccess && <div className="admin-success-banner">{productSuccess}</div>}
            {productError && <div className="auth-error">{productError}</div>}

            <form onSubmit={handleAddProduct} className="admin-form">
              <div className="form-group">
                <label className="form-label">Product Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Leather Air Sneakers"
                  value={newProduct.title}
                  onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-row-custom">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. shoes"
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="999"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Inventory Quantity</label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="10"
                  value={newProduct.inventory}
                  onChange={(e) => setNewProduct({ ...newProduct, inventory: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={newProduct.image_url}
                  onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Product Description</label>
                <textarea
                  required
                  placeholder="Tell customers about this product..."
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  className="review-textarea"
                  style={{ minHeight: '120px' }}
                ></textarea>
              </div>

              <button type="submit" className="btn-primary full-width" style={{ marginTop: '1rem' }}>
                Add Catalog Row
              </button>
            </form>
          </div>
        )}

        {/* MANAGE USERS TAB */}
        {activeTab === 'users' && (
          <div className="users-section">
            <h2 className="section-title">User Accounts Directory</h2>

            {userSuccess && <div className="admin-success-banner">{userSuccess}</div>}
            {userError && <div className="auth-error">{userError}</div>}

            {usersLoading ? (
              <Loader text="Loading Users" />
            ) : users.length === 0 ? (
              <div className="empty-state">No registered users.</div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => {
                      let displayAddress = u.address || 'N/A';
                      let displayPhone = u.phone || 'N/A';
                      
                      if (u.address) {
                        try {
                          const parsed = JSON.parse(u.address);
                          if (Array.isArray(parsed) && parsed.length > 0) {
                            const firstAddr = parsed[0];
                            displayAddress = `${firstAddr.address}, ${firstAddr.city} - ${firstAddr.pincode}`;
                            if (!u.phone && firstAddr.phone) {
                              displayPhone = firstAddr.phone;
                            }
                          } else if (parsed && typeof parsed === 'object') {
                            displayAddress = `${parsed.address || ''}, ${parsed.city || ''} - ${parsed.pincode || ''}`;
                            if (!u.phone && parsed.phone) {
                              displayPhone = parsed.phone;
                            }
                          }
                        } catch (e) {
                          // Not JSON
                        }
                      }
                      
                      return (
                        <tr key={u.id}>
                          <td>#{u.id}</td>

                        {/* If editing this user inline */}
                        {editingUserId === u.id ? (
                          <>
                            <td>
                              <input
                                type="text"
                                value={editUserData.name}
                                onChange={(e) => setEditUserData({ ...editUserData, name: e.target.value })}
                                className="form-input compact-input"
                                required
                              />
                            </td>
                            <td>
                              <input
                                type="email"
                                value={editUserData.email}
                                onChange={(e) => setEditUserData({ ...editUserData, email: e.target.value })}
                                className="form-input compact-input"
                                required
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                value={editUserData.phone}
                                onChange={(e) => setEditUserData({ ...editUserData, phone: e.target.value })}
                                className="form-input compact-input"
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                value={editUserData.address}
                                onChange={(e) => setEditUserData({ ...editUserData, address: e.target.value })}
                                className="form-input compact-input"
                              />
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                  onClick={(e) => handleEditUserSubmit(e, u.id)}
                                  className="admin-btn-save"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingUserId(null)}
                                  className="admin-btn-cancel"
                                >
                                  Cancel
                                </button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="admin-table-bold">{u.name}</td>
                            <td>{u.email}</td>
                            <td>{displayPhone}</td>
                            <td>{displayAddress}</td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                  onClick={() => startEditUser(u)}
                                  className="admin-btn-edit"
                                >
                                  Edit
                                </button>
                                {u.email !== 'admin@cartify.com' && (
                                  <button
                                    onClick={() => handleDeleteUser(u.id)}
                                    className="admin-btn-delete"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
      {userToDelete && (
        <div className="invoice-modal-overlay" style={{ animation: 'fadeIn 0.2s ease', zIndex: 1100 }}>
          <div className="cancel-confirm-card">
            <h3 className="cancel-modal-title">Delete User</h3>
            <p className="cancel-modal-desc">
              Are you sure you want to delete this user profile? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', width: '100%' }}>
              <button 
                className="cancel-btn-yes" 
                onClick={confirmDeleteUser}
              >
                Yes, Delete
              </button>
              <button 
                className="cancel-btn-keep" 
                onClick={() => setUserToDelete(null)}
              >
                Keep User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;