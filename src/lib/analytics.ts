import type { Order, Product } from "./types";

// Philippine time (UTC+8) so days, weeks and months match local dates
const PH = 8 * 3600e3;
const ph = (d: string | number | Date) => new Date(new Date(d).getTime() + PH);
export const dayKey = (d: string | number | Date) => ph(d).toISOString().slice(0, 10);
export const monthKey = (d: string | number | Date) => ph(d).toISOString().slice(0, 7);
export const weekKey = (d: string | number | Date) => {
  const x = ph(d);
  const diff = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - diff);
  return x.toISOString().slice(0, 10);
};

export const LOW_STOCK = 10;
export const isLow = (p: Pick<Product, "status" | "stock">) => p.status === "MARKET_READY" && p.stock <= LOW_STOCK;

export interface Bucket { label: string; sales: number; orders: number }
const amount = (o: Order) => o.quantity * o.product.price;
const when = (o: Order) => o.completedAt || o.createdAt;

function buckets(orders: Order[], keyFn: (d: string) => string, keys: string[]): Bucket[] {
  const m: Record<string, Bucket> = Object.fromEntries(keys.map((k) => [k, { label: k, sales: 0, orders: 0 }]));
  orders.forEach((o) => {
    const b = m[keyFn(when(o))];
    if (b) { b.sales += amount(o); b.orders += 1; }
  });
  return keys.map((k) => { const b = m[k]!; return { ...b, sales: Math.round(b.sales * 100) / 100 }; });
}
const lastKeys = (n: number, step: number, keyFn: (d: number) => string, now: number) => {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(keyFn(now - i * step));
  return [...new Set(out)];
};

// Same numbers the original server computed for the Staff/Admin dashboards and sales reports
export function getAnalytics(allOrders: Order[], products: Product[], pendingInquiries: number, now = Date.now()) {
  const done = allOrders.filter((o) => o.status === "COMPLETED");
  const sum = (l: Order[]) => l.reduce((s, o) => s + amount(o), 0);
  const sold: Record<number, { name: string; qty: number; revenue: number }> = {};
  done.forEach((o) => {
    const b = (sold[o.productId] ||= { name: o.product.name, qty: 0, revenue: 0 });
    b.qty += o.quantity;
    b.revenue += amount(o);
  });
  const inPeriod = (fn: (d: string) => string, k: string) => done.filter((o) => fn(when(o)) === k);
  const sortedProducts = [...products].sort((a, b) => a.name.localeCompare(b.name));
  const name = (o: Order) => o.customer?.name || o.customerName;
  return {
    summary: {
      totalSales: sum(done), completedOrders: done.length,
      today: sum(inPeriod(dayKey, dayKey(now))), thisWeek: sum(inPeriod(weekKey, weekKey(now))), thisMonth: sum(inPeriod(monthKey, monthKey(now))),
      pendingOrders: allOrders.filter((o) => o.status === "PENDING").length, pendingInquiries,
      lowStockCount: products.filter(isLow).length, openValue: sum(allOrders.filter((o) => o.status !== "COMPLETED")),
      inventoryValue: products.reduce((s, p) => s + p.stock * p.price, 0),
    },
    daily: buckets(done, dayKey, lastKeys(14, 864e5, dayKey, now)),
    weekly: buckets(done, weekKey, lastKeys(8, 7 * 864e5, weekKey, now)),
    monthly: buckets(done, monthKey, lastKeys(6, 30 * 864e5, monthKey, now)),
    best: Object.values(sold).sort((a, b) => b.qty - a.qty).slice(0, 5),
    inventory: sortedProducts.map((p) => ({ id: p.id, name: p.name, status: p.status, stock: p.stock, price: p.price, value: p.stock * p.price, low: isLow(p) })),
    lowStock: sortedProducts.filter(isLow).map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
    pending: allOrders.filter((o) => o.status === "PENDING").slice(0, 8).map((o) => ({ id: o.id, code: o.code, customer: name(o), product: o.product.name, quantity: o.quantity, type: o.type })),
    transactions: done.slice(0, 50).map((o) => ({ id: o.id, code: o.code, customer: name(o), product: o.product.name, quantity: o.quantity, amount: amount(o), completedAt: when(o) })),
    recent: allOrders.slice(0, 8).map((o) => ({ id: o.id, code: o.code, customer: name(o), product: o.product.name, quantity: o.quantity, amount: amount(o), status: o.status, createdAt: o.createdAt })),
  };
}
export type Analytics = ReturnType<typeof getAnalytics>;
export type Range = "daily" | "weekly" | "monthly";
