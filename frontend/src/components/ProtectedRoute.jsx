import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import Loader from './Loader';

const ProtectedRoute = ({ children, adminOnly = false, shopperOnly = false, requireAuth = true }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <Loader text="Authenticating" fullScreen={true} />;
  }

  // Redirect admin users who try to access shopper-only routes (like shop, cart, checkout) back to admin dashboard
  if (user && user.role === 'admin' && shopperOnly) {
    return <Navigate to="/admin" replace />;
  }

  // If authentication is required and the user is not logged in, redirect to login page
  if (requireAuth && !user) {
    return <Navigate to="/login" replace />;
  }

  // If the route is admin-only, but the logged-in user is not an admin, redirect to homepage
  if (adminOnly && (!user || user.role !== 'admin')) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;