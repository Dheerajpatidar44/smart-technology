"use client";
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiClient } from '@/lib/apiClient';

interface CartItem {
  _id: string;
  name: string;
  price: number;
  mrp?: number;
  discountPercent?: number;
  image: string;
  quantity: number;
  stock: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    setIsLoggedIn(!!token);
    
    if (token) {
      // Load from database if logged in
      loadCartFromDB();
    } else {
      // Load from localStorage if not logged in
      const saved = localStorage.getItem('cart');
      if (saved) setCart(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    // Listen for login/logout events
    const handleStorageChange = () => {
      const token = localStorage.getItem('token');
      const wasLoggedIn = isLoggedIn;
      setIsLoggedIn(!!token);
      
      if (!token && wasLoggedIn) {
        // User logged out - clear cart
        setCart([]);
        localStorage.removeItem('cart');
      } else if (token && !wasLoggedIn) {
        // User logged in - load from DB
        loadCartFromDB();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn) {
      // Sync with database
      syncCartToDB();
    } else {
      // Save to localStorage
      localStorage.setItem('cart', JSON.stringify(cart));
    }
  }, [cart, isLoggedIn]);

  const loadCartFromDB = async () => {
    try {
      const res = await apiClient('/cart', {}, 'token');
      if (res.ok) {
        const data = await res.json();
        setCart(data);
      }
    } catch (error) {
      console.error('Failed to load cart from DB');
    }
  };

  const syncCartToDB = async () => {
    try {
      await apiClient('/cart/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart })
      }, 'token');
    } catch (error) {
      console.error('Failed to sync cart');
    }
  };

  const addToCart = (item: Omit<CartItem, 'quantity'>) => {
    setCart(prev => {
      const existing = prev.find(i => i._id === item._id);
      if (existing) {
        return prev.map(i => i._id === item._id ? { ...i, quantity: Math.min(i.quantity + 1, item.stock) } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i._id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    setCart(prev => prev.map(i => i._id === id ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock)) } : i));
  };

  const clearCart = () => setCart([]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartCount, cartTotal }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
