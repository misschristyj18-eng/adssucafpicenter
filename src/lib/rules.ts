import type { Batch, Order, OrderStatus, Product, Role } from "./types";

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

// Low stock: a market-ready product with fewer than 10 packs
export const LOW_STOCK_LIMIT = 10;
export const isLow = (p: Pick<Product, "status" | "stock">) => p.status === "MARKET_READY" && p.stock < LOW_STOCK_LIMIT;

// Promo code discount, rounded to the centavo per item (the same way the database saves it)
const cents = (n: number) => Math.round(n * 100) / 100;
export function discountFor(items: { price: number; qty: number }[], percent: number) {
  const pct = Math.min(100, Math.max(0, Math.round(percent || 0)));
  return cents(items.reduce((s, i) => s + cents((i.price * i.qty * pct) / 100), 0));
}
// What one order line costs after its promo discount
export const lineTotal = (o: Pick<Order, "quantity" | "discountAmount"> & { product: Pick<Product, "price"> }) =>
  cents(o.product.price * o.quantity - (o.discountAmount || 0));

// Demand forecast: open pre-orders that are not yet covered by a batch, per product (largest first)
export function demandForecast(preorders: Pick<Order, "status" | "batchId" | "quantity" | "productId" | "product">[]) {
  const need: Record<number, { name: string; packs: number }> = {};
  preorders.filter((o) => o.status !== "COMPLETED" && !o.batchId).forEach((o) => {
    (need[o.productId] ||= { name: o.product.name, packs: 0 }).packs += o.quantity;
  });
  return Object.values(need).sort((a, b) => b.packs - a.packs);
}

// Spoilage: a batch can be logged as spoiled once it is within the warning window or already expired
export const canLogSpoiled = (b: Pick<Batch, "expDate" | "isSpoiled">, warnDays: number, now = Date.now()) =>
  !b.isSpoiled && new Date(b.expDate).getTime() <= now + Math.max(0, warnDays) * 864e5;

// Packs logged as spoiled during the current month (Philippine time)
const phMonth = (d: string | number) => new Date(new Date(d).getTime() + 8 * 3600e3).toISOString().slice(0, 7);
export const spoiledThisMonth = (batches: Pick<Batch, "isSpoiled" | "spoiledAt" | "spoiledQty">[], now = Date.now()) =>
  batches.filter((b) => b.isSpoiled && b.spoiledAt && phMonth(b.spoiledAt) === phMonth(now)).reduce((s, b) => s + b.spoiledQty, 0);

// Order tracking bar for active orders: Pending -> Processing -> Ready for Pickup
export const TRACK_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "Pending" }, { status: "PROCESSING", label: "Processing" }, { status: "READY", label: "Ready for Pickup" },
];
export const trackStep = (status: OrderStatus) => (status === "COMPLETED" ? TRACK_STEPS.length - 1 : Math.max(0, TRACK_STEPS.findIndex((s) => s.status === status)));

/* ---------- CAFPI impact figures (public Impact page) ---------- */
type ImpactSettings = { impact_farmers?: string; impact_msme?: string; impact_raw_kg?: string; impact_innovations?: string };
const wholeNumber = (v?: string) => (v && /^\d+$/.test(v.trim()) ? Number(v.trim()) : null);
const thousands = (n: number) => n.toLocaleString("en-US");
// Turns the saved settings into the four cards. A missing value shows "-" instead of a made-up number.
export function impactFigures(s?: ImpactSettings | null) {
  const farmers = wholeNumber(s?.impact_farmers), msme = wholeNumber(s?.impact_msme);
  const kg = wholeNumber(s?.impact_raw_kg), innov = wholeNumber(s?.impact_innovations);
  return [
    { key: "farmers", icon: "people", label: "Local Farmers & Fisherfolk Supported", value: farmers === null ? "-" : thousands(farmers), hint: "" },
    { key: "msme", icon: "store", label: "Active MSME Partners", value: msme === null ? "-" : thousands(msme), hint: "" },
    { key: "raw", icon: "leaf", label: "Raw Materials Sourced Locally (kg)", value: kg === null ? "-" : `${thousands(kg)} kg`, hint: "" },
    { key: "innov", icon: "bulb", label: "Food Innovations Developed", value: innov === null ? "-" : thousands(innov), hint: innov === null ? "" : `${innov} priority ${innov === 1 ? "commodity" : "commodities"}` },
  ];
}

/* ---------- QR scan -> batch code (Trace a Batch) ---------- */
// Our QR labels hold a URL like https://site/trace/CCM-DEMO-001, but older or hand-made labels may hold just the code.
// Returns the batch code, or null when the scanned text is not a usable batch code.
export function batchCodeFromScan(raw: string): string | null {
  let text = raw.trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) {
    try {
      const parts = new URL(text).pathname.split("/").filter(Boolean);
      text = decodeURIComponent(parts[parts.length - 1] ?? "");
    } catch { return null; }
  }
  text = text.trim();
  return /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(text) ? text : null;
}
