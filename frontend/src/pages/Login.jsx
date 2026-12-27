import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Track hover status for the close button to morph its color
  const [exitHover, setExitHover] = useState(false);

  const { login, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // Function to navigate back to the home page on exit
  const handleExit = () => {
    navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      // Call the login action from context and wait for backend response
      const resData = await login(email, password);

      // Prevent admin users from logging in through the regular shopper login page
      if (resData && resData.user && resData.user.role === 'admin') {
        await logout();
        setError("Access Denied: Admins must use the secure admin portal to sign in.");
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to sign in. Please check your email and password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      {/* Top right admin entry button on the main viewport page, not inside the login box */}
      <Link 
        to="/admin-login" 
        className="admin-portal-link"
        style={{ 
          position: 'absolute', 
          top: '60px', 
          right: '30px', 
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '0.6rem 1.2rem',
          fontSize: '0.9rem', 
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          cursor: 'pointer', 
          background: 'rgba(255, 158, 0, 0.1)', 
          border: '1px solid var(--accent-primary)',
          borderRadius: '30px',
          color: 'var(--accent-primary)',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          boxShadow: '0 0 10px rgba(255, 158, 0, 0.1)',
          zIndex: 10
        }}
        title="Admin secure login"
      >
        <span>🛡️</span>
        <span>Admin Login</span>
      </Link>

      <div className="glow-bubble gb-1"></div>
      <div className="glow-bubble gb-2"></div>
      
      {/* Standard User Auth Card - Relative positioned to contain the absolute close button */}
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
            fontSize: '1.4rem',
            color: exitHover ? '#ef4444' : 'var(--text-primary)',
            textShadow: exitHover ? '0 0 8px #ef4444' : 'none',
            cursor: 'pointer',
            transition: 'color 0.2s ease, text-shadow 0.2s ease',
            background: 'none',
            border: 'none',
            padding: '0.2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10
          }}
          title="Exit to previous page"
        >
          ✕
        </button>

        <div style={{ textAlign: 'center', marginTop: '0.75rem', marginBottom: '0.25rem' }}>
          <span className="brand-logo" style={{ color: 'var(--accent-primary)', fontSize: '1.3rem' }}>✦ cartify®</span>
        </div>
        <h2 className="auth-title" style={{ color: 'var(--text-primary)', marginTop: '0.5rem' }}>Welcome Back</h2>
        <p className="auth-subtitle" style={{ color: 'var(--text-secondary)' }}>Sign in to continue to Cartify</p>
        
        {error && <div className="auth-error">{error}</div>}
        
        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--text-primary)' }}>Email Address</label>
          <input
            type="email"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="form-input"
            autoComplete="username"
          />
        </div>
 
        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--text-primary)' }}>Password</label>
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
 
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary full-width"
          style={{
            marginTop: '0.5rem',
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
              Signing in...
            </>
          ) : (
            'Login'
          )}
        </button>
 
        <p className="auth-footer-text" style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
          Don't have an account? <Link to="/register" className="auth-link">Register</Link>
        </p>
      </form>
    </div>
  );
};

export default Login;