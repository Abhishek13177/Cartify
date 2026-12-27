import React from 'react';
import { useRouteError, Link, useNavigate } from 'react-router-dom';
import { Home, RefreshCw, ArrowLeft } from 'lucide-react';

const ErrorPage = ({ is404 = false }) => {
  const error = useRouteError();
  const navigate = useNavigate();

  const isNotFound = is404 || error?.status === 404 || error?.statusText === 'Not Found';

  return (
    <div className="error-page-wrapper-standalone">
      <div className="error-page-card">
        {/* User-provided Storyset 404 lost in space SVG Illustration */}
        <div className="error-illustration-wrapper">
          <img
            src="/404 error lost in space.svg"
            alt="404 Error - Lost in Space"
            className="error-illustration-img"
          />
        </div>

        {/* Text Details */}
        <div className="error-content-text">
          <span className="error-badge-tag">
            {isNotFound ? '404 Error' : 'Application Alert'}
          </span>
          <h1 className="error-title">
            {isNotFound ? 'Oops! Page Not Found' : 'Something Went Wrong'}
          </h1>
          <p className="error-subtitle">
            {isNotFound
              ? 'The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.'
              : error?.message || 'An unexpected error occurred while rendering this page.'}
          </p>

          {/* Action Buttons */}
          <div className="error-actions-row">
            <button onClick={() => navigate(-1)} className="btn-error-secondary">
              <ArrowLeft size={18} />
              Go Back
            </button>

            <Link to="/" className="btn-error-primary">
              <Home size={18} />
              Return to Home
            </Link>

            <button onClick={() => window.location.reload()} className="btn-error-outline" title="Reload Page">
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ErrorPage;
