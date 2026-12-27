import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CartContext } from '../context/CartContext';
import { WishlistContext } from '../context/WishlistContext';
import { Search, User, Heart, ShoppingBag, Sun, Moon, Menu, X } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { cart } = useContext(CartContext);
  const { wishlist } = useContext(WishlistContext) || { wishlist: [] };

  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(() => {
    return document.documentElement.classList.contains('dark') || 
           localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  // Sync input value with URL search params changes (e.g. backward navigation)
  useEffect(() => {
    setSearchQuery(searchParams.get('search') || '');
  }, [searchParams]);

  // Debounced search trigger: execute vector search 1.5s after user stops typing
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      const currentSearch = searchParams.get('search') || '';
      if (searchQuery.trim() !== currentSearch) {
        if (searchQuery.trim()) {
          navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
        } else if (currentSearch) {
          navigate('/');
        }
      }
    }, 1500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, navigate, searchParams]);

  const handleClear = () => {
    setSearchQuery('');
    navigate('/');
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    const targetPath = user?.role === 'admin' ? '/admin' : '/';
    const hasQueryOrHash = Boolean(window.location.search || window.location.hash);
    setSearchQuery('');
    if (window.location.pathname === targetPath && !hasQueryOrHash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(targetPath);
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 50);
    }
  };

  const handleHomeClick = (e) => {
    e.preventDefault();
    const hasQueryOrHash = Boolean(window.location.search || window.location.hash);
    setSearchQuery('');
    if (window.location.pathname === '/' && !hasQueryOrHash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 50);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/');
    }
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Brand Logo */}
        <Link to={user?.role === 'admin' ? "/admin" : "/"} onClick={handleLogoClick} className="brand-logo">✦ cartify®</Link>
        
        {/* Center Menu Links */}
        <div className="nav-links-center">
          {user?.role === 'admin' ? (
            <Link to="/admin" className="nav-link-item font-bold" style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>
              Admin Dashboard
            </Link>
          ) : (
            <>
              <Link to="/" onClick={handleHomeClick} className="nav-link-item">Home</Link>
              <a 
                href="#categories-section" 
                className="nav-link-item"
                onClick={(e) => {
                  const el = document.getElementById('categories-section');
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el.classList.remove('category-highlight-pulse');
                    void el.offsetWidth;
                    el.classList.add('category-highlight-pulse');
                    setTimeout(() => el.classList.remove('category-highlight-pulse'), 2500);
                  } else {
                    e.preventDefault();
                    navigate('/#categories-section');
                  }
                }}
              >
                Categories
              </a>
              <a 
                href="#main-footer" 
                className="nav-link-item"
                onClick={(e) => {
                  const el = document.getElementById('main-footer');
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    e.preventDefault();
                    navigate('/#main-footer');
                  }
                }}
              >
                Contact Us
              </a>
              {user && <Link to="/orders" className="nav-link-item">Orders</Link>}
            </>
          )}
        </div>

        {/* Right Actions */}
        <div className="nav-actions-right">
          {/* Minimal Search Bar (Shopper Only) */}
          {user?.role !== 'admin' && (
            <form onSubmit={handleSearch} className="search-form-minimal">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input-minimal"
              />
              {searchQuery && (
                <button 
                  type="button" 
                  onClick={handleClear} 
                  className="search-clear-btn" 
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
              <button type="submit" className="search-icon-btn" aria-label="Search">
                <Search size={16} />
              </button>
            </form>
          )}

          {/* Profile Icon Link (Shopper Only) */}
          {user?.role !== 'admin' && (
            <Link to="/profile" className="nav-icon-wrapper" title="Profile">
              <User size={20} className="nav-icon" />
            </Link>
          )}

          {/* Wishlist Link (Mobile/tablet fallback icon) (Shopper Only) */}
          {user?.role !== 'admin' && (
            <Link to="/wishlist" data-wishlist-target="true" className="nav-icon-wrapper mobile-only-icon" title="Wishlist">
              <Heart size={20} className="nav-icon" />
              {wishlist?.length > 0 && <span className="badge-overlay">{wishlist.length}</span>}
            </Link>
          )}

          {/* Cart Icon Link (Shopper Only) */}
          {user?.role !== 'admin' && (
            <Link to="/cart" data-cart-target="true" className="nav-icon-wrapper mobile-only-icon" title="Cart">
              <ShoppingBag size={20} className="nav-icon" />
              {cart?.length > 0 && <span className="badge-overlay">{cart.length}</span>}
            </Link>
          )}

          {/* Theme Toggle Button */}
          <button type="button" onClick={toggleTheme} className="theme-toggle-btn" aria-label="Toggle Theme">
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {/* Capsule CTA Button */}
          {user ? (
            <button type="button" onClick={logout} className="nav-btn-capsule">Logout</button>
          ) : (
            <Link to="/login" className="nav-btn-capsule">Login/Signup</Link>
          )}

          {/* Hamburger Menu (Mobile Toggle) */}
          <button 
            type="button" 
            onClick={() => setMenuOpen(!menuOpen)} 
            className="hamburger-btn"
            aria-label="Toggle Menu"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        {menuOpen && (
          <div className="mobile-dropdown-menu">
            {user?.role === 'admin' ? (
              <>
                <Link to="/admin" onClick={() => setMenuOpen(false)}>Admin Dashboard</Link>
                <button type="button" onClick={() => { logout(); setMenuOpen(false); }} className="nav-logout-btn" style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'block', width: '100%', textAlign: 'left' }}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/" onClick={(e) => { setMenuOpen(false); handleHomeClick(e); }}>Home</Link>
                <a 
                  href="#categories-section" 
                  onClick={(e) => {
                    setMenuOpen(false);
                    const el = document.getElementById('categories-section');
                    if (el) {
                      e.preventDefault();
                      el.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      e.preventDefault();
                      navigate('/#categories-section');
                    }
                  }}
                >
                  Categories
                </a>
                <a 
                  href="#main-footer" 
                  onClick={(e) => {
                    setMenuOpen(false);
                    const el = document.getElementById('main-footer');
                    if (el) {
                      e.preventDefault();
                      el.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      e.preventDefault();
                      navigate('/#main-footer');
                    }
                  }}
                >
                  Contact Us
                </a>
                {user ? (
                  <>
                    <Link to="/orders" onClick={() => setMenuOpen(false)}>Orders</Link>
                    <Link to="/profile" onClick={() => setMenuOpen(false)}>Profile</Link>
                    <button type="button" onClick={() => { logout(); setMenuOpen(false); }} className="nav-logout-btn" style={{ border: 'none', background: 'none', cursor: 'pointer', display: 'block', width: '100%' }}>
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMenuOpen(false)}>Login</Link>
                    <Link to="/register" onClick={() => setMenuOpen(false)}>Register</Link>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Mobile-Only Attached Sticky Search Bar (Shopper Only) */}
      {user?.role !== 'admin' && (
        <div className="navbar-mobile-search">
          <form onSubmit={handleSearch} className="mobile-search-form-navbar">
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mobile-search-input-navbar"
            />
            <button type="submit" className="search-icon-btn" aria-label="Search">
              <Search size={16} />
            </button>
          </form>
        </div>
      )}
    </nav>
  );
};

export default Navbar;