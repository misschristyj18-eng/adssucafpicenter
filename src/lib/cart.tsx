import { createContext, useContext, useState, type ReactNode } from "react";
import type { Product } from "./types";

interface CartItem { product: Product; qty: number }
interface CartValue {
  items: CartItem[]; add: (p: Product) => void; addMany: (list: CartItem[]) => void; setQty: (id: number, qty: number) => void; remove: (id: number) => void;
  clear: () => void; total: number; count: number;
}
const Ctx = createContext<CartValue | null>(null);
export const useCart = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used inside CartProvider");
  return v;
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const add = (product: Product) =>
    setItems((cur) => {
      const found = cur.find((i) => i.product.id === product.id);
      return found ? cur.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i)) : [...cur, { product, qty: 1 }];
    });
  // Order Again: add several products with their quantities at once
  const addMany = (list: CartItem[]) =>
    setItems((cur) => {
      const next = [...cur];
      list.forEach(({ product, qty }) => {
        const i = next.findIndex((x) => x.product.id === product.id);
        if (i >= 0) next[i] = { product, qty: next[i]!.qty + qty };
        else next.push({ product, qty });
      });
      return next;
    });
  const setQty = (id: number, qty: number) => setItems((cur) => cur.map((i) => (i.product.id === id ? { ...i, qty: Math.max(1, qty) } : i)));
  const remove = (id: number) => setItems((cur) => cur.filter((i) => i.product.id !== id));
  const clear = () => setItems([]);
  const total = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  return <Ctx.Provider value={{ items, add, addMany, setQty, remove, clear, total, count }}>{children}</Ctx.Provider>;
}
