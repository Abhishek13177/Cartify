import React, { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';

export const CartContext = createContext({
  cart: [],
  addToCart: () => {},
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  totalAmount: 0,
});

const readCartForUser = (userId, legacyEmail) => {
  if (!userId) return [];
  try {
    const idKey = `cart_${userId}`;
    const savedById = localStorage.getItem(idKey);
    if (savedById) {
      return JSON.parse(savedById);
    }
    // One-time migration fallback from legacy email-keyed cart
    if (legacyEmail) {
      const legacyKey = `cart_${legacyEmail}`;
      const savedLegacy = localStorage.getItem(legacyKey);
      if (savedLegacy) {
        localStorage.setItem(idKey, savedLegacy);
        localStorage.removeItem(legacyKey);
        return JSON.parse(savedLegacy);
      }
    }
  } catch {
    // Ignore storage/parse errors
  }
  return [];
};

export const CartProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const userId = user?.id ? String(user.id) : '';
  const legacyEmail = user?.email || '';

  const [cartsByUserId, setCartsByUserId] = useState({});

  useEffect(() => {
    if (userId && !(userId in cartsByUserId)) {
      const loadedCart = readCartForUser(userId, legacyEmail);
      setCartsByUserId((prev) => ({
        ...prev,
        [userId]: loadedCart,
      }));
    }
  }, [userId, legacyEmail, cartsByUserId]);

  const cart = userId ? (cartsByUserId[userId] || []) : [];

  const persistCart = (uid, nextCart) => {
    try {
      localStorage.setItem(`cart_${uid}`, JSON.stringify(nextCart));
    } catch {
      // Ignore storage quota errors
    }
  };

  const addToCart = (product) => {
    if (!userId) return;
    setCartsByUserId((prev) => {
      const prevCart = prev[userId] || [];
      const existing = prevCart.find((item) => item.id === product.id);
      const maxStock = product.inventory ?? Infinity;
      let nextCart;

      if (existing) {
        if (existing.quantity >= maxStock) {
          alert(`Quantity reset to maximum available inventory (${maxStock}).`);
          nextCart = prevCart.map((item) =>
            item.id === product.id ? { ...item, quantity: maxStock } : item
          );
        } else {
          nextCart = prevCart.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
      } else {
        nextCart = [...prevCart, { ...product, quantity: Math.min(1, maxStock) }];
      }

      persistCart(userId, nextCart);
      return { ...prev, [userId]: nextCart };
    });
  };

  const removeFromCart = (id) => {
    if (!userId) return;
    setCartsByUserId((prev) => {
      const prevCart = prev[userId] || [];
      const nextCart = prevCart.filter((item) => item.id !== id);
      persistCart(userId, nextCart);
      return { ...prev, [userId]: nextCart };
    });
  };

  const updateQuantity = (id, quantity) => {
    if (!userId) return;
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCartsByUserId((prev) => {
      const prevCart = prev[userId] || [];
      const nextCart = prevCart.map((item) => {
        if (item.id === id) {
          const maxStock = item.inventory ?? Infinity;
          if (quantity > maxStock) {
            alert(`Quantity reset to total available inventory (${maxStock}).`);
            return { ...item, quantity: maxStock };
          }
          return { ...item, quantity };
        }
        return item;
      });

      persistCart(userId, nextCart);
      return { ...prev, [userId]: nextCart };
    });
  };

  const clearCart = () => {
    if (!userId) return;
    persistCart(userId, []);
    setCartsByUserId((prev) => ({ ...prev, [userId]: [] }));
  };

  const totalAmount = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, totalAmount }}
    >
      {children}
    </CartContext.Provider>
  );
};
