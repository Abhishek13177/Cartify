import React, { useEffect } from 'react';
import "./index.css";
import { createBrowserRouter, RouterProvider, Outlet, useLocation } from 'react-router-dom'; // Import useLocation to check the active route path
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ThemeProvider } from './context/ThemeContext';
import { WishlistProvider } from './context/WishlistContext'; // Import wishlist provider to handle item favorites
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Wishlist from './pages/Wishlist'; // Import Wishlist page component
import AdminLogin from './pages/AdminLogin'; // Import AdminLogin page component
import ErrorPage from './pages/ErrorPage'; // Custom Error Boundary & 404 Page

import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Root Layout component wrapping all context providers
const RootLayout = () => {
  const location = useLocation(); // Retrieve the current active path location
  
  // Scroll to top of the page on route changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Flag indicating if we are on one of the authentication pages
  const isAuthPage = ['/login', '/register', '/admin-login'].includes(location.pathname);
  const isCheckoutOrCart = ['/checkout', '/cart'].includes(location.pathname);

  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            {/* Main application container rendering header (only on shopper pages) and routing page views */}
            <div className={`app-container ${!isAuthPage ? 'has-navbar' : ''}`}>
              {!isAuthPage && <Navbar />}
              <Outlet />
              {!isAuthPage && !isCheckoutOrCart && <Footer />}
            </div>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

// Define React Router routes
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: '/',
        element: (
          <ProtectedRoute shopperOnly={true} requireAuth={false}>
            <Home />
          </ProtectedRoute>
        ),
      },
      {
        path: '/login',
        element: <Login />,
      },
      {
        path: '/register',
        element: <Register />,
      },
      {
        path: '/admin-login', // Admin portal login routing route
        element: <AdminLogin />,
      },
      {
        path: '/cart',
        element: (
          <ProtectedRoute shopperOnly={true} requireAuth={true}>
            <Cart />
          </ProtectedRoute>
        ),
      },
      {
        path: '/wishlist', // Wishlist view endpoint route
        element: (
          <ProtectedRoute shopperOnly={true} requireAuth={true}>
            <Wishlist />
          </ProtectedRoute>
        ),
      },
      {
        path: '/checkout',
        element: (
          <ProtectedRoute shopperOnly={true} requireAuth={true}>
            <Checkout />
          </ProtectedRoute>
        ),
      },
      {
        path: '/orders',
        element: (
          <ProtectedRoute shopperOnly={true} requireAuth={true}>
            <Orders />
          </ProtectedRoute>
        ),
      },
      {
        path: '/profile',
        element: (
          <ProtectedRoute shopperOnly={true} requireAuth={true}>
            <Profile />
          </ProtectedRoute>
        ),
      },
      {
        path: '/admin',
        element: (
          <ProtectedRoute adminOnly={true}>
            <AdminDashboard />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <ErrorPage is404={true} />,
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
