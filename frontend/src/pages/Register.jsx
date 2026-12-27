import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { getFriendlyErrorMessage } from '../utils/friendlyError';
import AmbientGlassBackdrop from '../components/AmbientGlassBackdrop';

const Register = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Track hover status for the close button to morph its color
  const [exitHover, setExitHover] = useState(false);

  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  // Function to navigate back to the home page on exit
  const handleExit = () => {
    navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Email regex validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // Password strength validation
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    const hasNumber = /\d/.test(formData.password);
    const hasLetterOrSpecial = /[a-zA-Z!@#$%^&*(),.?":{}|<>]/.test(formData.password);
    if (!hasNumber || !hasLetterOrSpecial) {
      setError("Password must contain at least one number and one letter or special character.");
      return;
    }

    setSubmitting(true);
    try {
      await register(formData);
      navigate('/');
    } catch (err) {
      setError(getFriendlyErrorMessage(err, "We couldn't create your account right now. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container" style={{ position: 'relative' }}>
      <AmbientGlassBackdrop />
      <div className="glow-bubble gb-1"></div>
      <div className="glow-bubble gb-3"></div>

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
        <h2 className="auth-title" style={{ color: 'var(--text-primary)', marginTop: '0.5rem' }}>Create Account</h2>
        <p className="auth-subtitle" style={{ color: 'var(--text-secondary)' }}>Get started with a new Cartify profile</p>
        
        {error && <div className="auth-error">{error}</div>}

        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--text-primary)' }}>Full Name</label>
          <input
            type="text"
            required
            placeholder="John Doe"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ color: 'var(--text-primary)' }}>Email Address</label>
          <input
            type="email"
            required
            placeholder="name@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="form-input"
              autoComplete="new-password"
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
              Creating account...
            </>
          ) : (
            'Register'
          )}
        </button>

        <p className="auth-footer-text" style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
          Already registered? <Link to="/login" className="auth-link">Login</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;