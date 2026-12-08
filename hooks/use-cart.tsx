'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

export interface CartItem {
  gameId: string;
  slug: string;
  gameName: string;
  productType: 'digital' | 'physical';
  packageId: string;
  packageName: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>, qty?: number) => void;
  removeItem: (gameId: string, packageId: string) => void;
  updateQuantity: (gameId: string, packageId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = 'sonic_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persist = (next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addItem = useCallback((item: Omit<CartItem, 'quantity'>, qty: number = 1) => {
    setItems(prev => {
      const idx = prev.findIndex(
        x => x.gameId === item.gameId && x.packageId === item.packageId
      );
      let next: CartItem[];
      if (idx >= 0) {
        next = prev.map((x, i) =>
          i === idx ? { ...x, quantity: Math.min(20, x.quantity + qty) } : x
        );
      } else {
        next = [...prev, { ...item, quantity: Math.max(1, Math.min(20, qty)) }];
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setIsOpen(true);
  }, []);

  const removeItem = useCallback((gameId: string, packageId: string) => {
    setItems(prev => {
      const next = prev.filter(x => !(x.gameId === gameId && x.packageId === packageId));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const updateQuantity = useCallback((gameId: string, packageId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(gameId, packageId);
      return;
    }
    setItems(prev => {
      const next = prev.map(x =>
        x.gameId === gameId && x.packageId === packageId
          ? { ...x, quantity: Math.min(20, Math.max(1, quantity)) }
          : x
      );
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [removeItem]);

  const clearCart = useCallback(() => persist([]), []);

  const totalCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
