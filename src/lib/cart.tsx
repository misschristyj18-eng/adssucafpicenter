import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./auth";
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

// The cart is saved in this browser per account, so a page refresh keeps it and another account never sees it.
const keyFor = (userId: string) => `cafpi-cart-${userId}`;
function readCart(key: string): CartItem[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(list) ? list.filter((i) => i?.product?.id && Number.isInteger(i.qty) && i.qty > 0) : [];
  } catch { return []; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const loaded = useRef<string | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    loaded.current = null;
    setItems(userId ? readCart(keyFor(userId)) : []);
    loaded.current = userId;
  }, [userId]);
  useEffect(() => {
    if (!userId || loaded.current !== userId) return;
    try { localStorage.setItem(keyFor(userId), JSON.stringify(items)); } catch { /* storage full or blocked */ }
  }, [items, userId]);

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
