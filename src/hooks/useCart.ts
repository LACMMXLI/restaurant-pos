'use client';

import { useState, useCallback, useMemo } from 'react';
import { TAX_RATE } from '@/config/constants';

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEOUT' | 'DELIVERY'>('DINE_IN');
  const [notes, setNotes] = useState('');
  const [customerId, setCustomerId] = useState<number | undefined>();

  const addItem = useCallback((product: { id: number; name: string; price: number }) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { productId: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
  }, []);

  const removeItem = useCallback((productId: number) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
  }, []);

  const updateItemNotes = useCallback((productId: number, notes: string) => {
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, notes } : i))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setNotes('');
    setCustomerId(undefined);
  }, []);

  const subtotal = useMemo(() => items.reduce((sum, i) => sum + i.price * i.quantity, 0), [items]);
  const taxAmount = useMemo(() => subtotal * TAX_RATE, [subtotal]);
  const total = useMemo(() => subtotal + taxAmount, [subtotal, taxAmount]);
  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  return {
    items,
    orderType,
    notes,
    customerId,
    subtotal,
    taxAmount,
    total,
    itemCount,
    addItem,
    removeItem,
    updateQuantity,
    updateItemNotes,
    clearCart,
    setOrderType,
    setNotes,
    setCustomerId,
  };
}
