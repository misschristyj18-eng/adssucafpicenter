import type { Order, Product, Role } from "./types";

// Who may open a protected page: ADMIN may open everything, others only pages listed for their role.
export const canAccess = (role: Role | null | undefined, allowed: Role[]) => !!role && (role === "ADMIN" || allowed.includes(role));

// Pre-order meter: "45 / 100 pre-orders reached". Percent is capped at 100.
export function preorderMeter(count: number, goal: number) {
  const g = Math.max(1, Math.round(goal || 100));
  const c = Math.max(0, Math.round(count || 0));
  return { count: c, goal: g, pct: Math.min(100, Math.round((c / g) * 100)), reached: c >= g };
}

// Order Again: the same products and quantities from a past order, using the current catalog.
// Products that are no longer market-ready or are sold out are skipped and reported by name.
export function reorderItems(orders: Pick<Order, "productId" | "quantity" | "product">[], catalog: Product[]) {
  const items: { product: Product; qty: number }[] = [];
  const skipped: string[] = [];
  const qty: Record<number, number> = {};
  orders.forEach((o) => { qty[o.productId] = (qty[o.productId] || 0) + o.quantity; });
  Object.entries(qty).forEach(([id, q]) => {
    const p = catalog.find((x) => x.id === Number(id));
    if (p && p.status === "MARKET_READY" && p.stock > 0) items.push({ product: p, qty: q });
    else skipped.push(p?.name || orders.find((o) => o.productId === Number(id))?.product.name || "A product");
  });
  return { items, skipped };
}
