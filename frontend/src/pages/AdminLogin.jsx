import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Eye, EyeOff, Shield, X, Loader2 } from 'lucide-react';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';

const AdminLogin = () => {
  // Credentials and error feedback state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Track hover status for the close button to morph its color
  const [exitHover, setExitHover] = useState(false);
  
  // Auth context controllers and router navigator
  const { login, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // Function to navigate back to the home page on exit
  const handleExit = () => {
    navigate('/');
  };

  // Handles administrative authorization requests
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);

    try {
      // Execute authentication request and get response data
      const resData = await login(email, password);

      // Verify if returned user object has administrative role flags
      if (resData && resData.user && resData.user.role === 'admin') {
        // Navigate directly to admin control panel dashboard
        navigate('/admin');
      } else {
        // Revert user session if they are not classified as an administrator
        await logout();
        setError("Access Denied: Not an administrator account.");
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to sign in. Please check your admin credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      {/* Background ambient neon spheres */}
      <div className="glow-bubble gb-1"></div>
      <div className="glow-bubble gb-2"></div>
      
      {/* Secure Terminal Glass Card Layout */}
      <form onSubmit={handleSubmit} className="auth-card glass-card" style={{ position: 'relative', color: 'var(--text-primary)' }}>
        {/* Dummy hidden inputs to intercept and prevent aggressive browser autofill */}
        <input type="text" name="prevent_autofill_email" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
        <input type="password" name="prevent_autofill_password" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
        
        {/* Absolute positioned close/exit button inside the login box */}
        <button 
          type="button"
          onClick={handleExit} 
          onMouseEnter={() => setExitHover(true)}
          onMouseLeave={() => setExitHover(false)}
          className="auth-close-btn"
          style={{
            position: 'absolute',
            top: '20px',
            left: '20px',
            color: exitHover ? '#ef4444' : 'var(--text-primary)',
            cursor: 'pointer',
            transition: 'color 0.2s ease, filter 0.2s ease',
            background: 'none',
            border: 'none',
            padding: '0.2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            filter: exitHover ? 'drop-shadow(0 0 4px #ef4444)' : 'none'
          }}
          title="Exit to previous page"
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', marginTop: '1.5rem' }}>
          <Shield size={42} color="var(--accent-primary)" style={{ filter: 'drop-shadow(0 0 8px var(--accent-primary))' }} />
        </div>
        
        <h2 className="auth-title" style={{ color: 'var(--text-primary)' }}>
          SECURE TERMINAL
        </h2>
        <p className="auth-subtitle" style={{ color: 'var(--text-secondary)' }}>System Administrator Authentication</p>
        
        {/* Error notification display */}
        {error && <div className="auth-error" style={{ borderLeft: '3px solid #ef4444' }}>{error}</div>}
        
        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--text-primary)' }}>Admin Email</label>
          <input
            type="email"
            required
            placeholder="admin@cartify.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="form-input"
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--text-primary)' }}>Security Password</label>
          <div className="password-input-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="password-toggle-btn"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          </div>
        </div>

        {/* Golden action button */}
        <button 
          type="submit"
          disabled={submitting}
          className="btn-primary full-width" 
          style={{ 
            marginTop: '0.8rem',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            opacity: submitting ? 0.8 : 1,
            cursor: submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              AUTHENTICATING...
            </>
          ) : (
            'AUTHENTICATE'
          )}
        </button>

        {/* Navigation link to switch back to normal shoppers login */}
        <p className="auth-footer-text" style={{ marginTop: '1.5rem', marginBottom: 0, color: 'var(--text-secondary)' }}>
          Regular User? <Link to="/login" className="auth-link" style={{ textDecoration: 'underline' }}>Back to Shopper Login</Link>
        </p>
      </form>
    </div>
  );
};

export default AdminLogin;
