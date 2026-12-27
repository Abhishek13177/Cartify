import React, { createContext, useState, useEffect, useContext } from 'react';
import { AuthContext } from './AuthContext';

export const WishlistContext = createContext({
  wishlist: [],
  addToWishlist: () => {},
  removeFromWishlist: () => {},
  isWishlisted: () => false,
});

const readWishlistForUser = (userId, legacyEmail) => {
  if (!userId) return [];
  try {
    const idKey = `wishlist_${userId}`;
    const savedById = localStorage.getItem(idKey);
    if (savedById) {
      return JSON.parse(savedById);
    }
    // One-time migration fallback from legacy email-keyed wishlist
    if (legacyEmail) {
      const legacyKey = `wishlist_${legacyEmail}`;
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

export const WishlistProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const userId = user?.id ? String(user.id) : '';
  const legacyEmail = user?.email || '';

  const [wishlistsByUserId, setWishlistsByUserId] = useState({});

  useEffect(() => {
    if (userId && !(userId in wishlistsByUserId)) {
      const loadedWishlist = readWishlistForUser(userId, legacyEmail);
      setWishlistsByUserId((prev) => ({
        ...prev,
        [userId]: loadedWishlist,
      }));
    }
  }, [userId, legacyEmail, wishlistsByUserId]);

  const wishlist = userId ? (wishlistsByUserId[userId] || []) : [];

  const persistWishlist = (uid, nextWishlist) => {
    try {
      localStorage.setItem(`wishlist_${uid}`, JSON.stringify(nextWishlist));
    } catch {
      // Ignore storage quota errors
    }
  };

  const addToWishlist = (product) => {
    if (!userId) return;
    setWishlistsByUserId((prev) => {
      const prevWishlist = prev[userId] || [];
      if (prevWishlist.some((item) => item.id === product.id)) {
        return prev;
      }
      const nextWishlist = [...prevWishlist, product];
      persistWishlist(userId, nextWishlist);
      return { ...prev, [userId]: nextWishlist };
    });
  };

  const removeFromWishlist = (productId) => {
    if (!userId) return;
    setWishlistsByUserId((prev) => {
      const prevWishlist = prev[userId] || [];
      const nextWishlist = prevWishlist.filter((item) => item.id !== productId);
      persistWishlist(userId, nextWishlist);
      return { ...prev, [userId]: nextWishlist };
    });
  };

  const isWishlisted = (productId) => {
    return wishlist.some((item) => item.id === productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, isWishlisted }}>
      {children}
    </WishlistContext.Provider>
  );
};
