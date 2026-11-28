import React, { createContext, useContext, useState } from "react";
import { Product } from "@/src/api";

type Line = { product: Product; quantity: number };
type Ctx = {
  lines: Line[];
  add: (p: Product, q?: number) => void;
  setQty: (id: string, q: number) => void;
  clear: () => void;
  count: number;
  total: number;
};

const CartContext = createContext<Ctx>({} as Ctx);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const add = (p: Product, q = 1) =>
    setLines((ls) => {
      const ex = ls.find((l) => l.product.id === p.id);
      if (ex) return ls.map((l) => (l.product.id === p.id ? { ...l, quantity: Math.min(l.quantity + q, 10) } : l));
      return [...ls, { product: p, quantity: q }];
    });
  const setQty = (id: string, q: number) =>
    setLines((ls) => (q <= 0 ? ls.filter((l) => l.product.id !== id) : ls.map((l) => (l.product.id === id ? { ...l, quantity: Math.min(q, 10) } : l))));
  const clear = () => setLines([]);
  const count = lines.reduce((a, l) => a + l.quantity, 0);
  const total = lines.reduce((a, l) => a + l.quantity * l.product.price, 0);
  return <CartContext.Provider value={{ lines, add, setQty, clear, count, total }}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
