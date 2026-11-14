import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { addReview, errMsg, getExpiring, getMyOrders, getMyReviews } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import type { Order, OrderStatus, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import OrderDetailModal, { FLOW } from "@/components/app/OrderDetailModal";
import { Page, Table, Badge, Empty, Stat, Modal, Msg, Stars, ProductImg, peso } from "@/components/app/ui";

const Tracker = ({ status }: { status: OrderStatus }) => (
  <div className="flex items-center gap-1">{FLOW.map((s, i) => <span key={s} className={cn("h-1.5 w-6 rounded-full", i <= FLOW.indexOf(status) ? "bg-forest" : "bg-border")} title={s} />)}</div>
);
// One group per pickup code (a checkout can contain several products)
export const groupByCode = (orders: Order[]) => Object.values(orders.reduce<Record<string, Order[]>>((m, o) => { (m[o.code] ||= []).push(o); return m; }, {}));
const groupTotal = (g: Order[]) => g.reduce((s, o) => s + o.product.price * o.quantity, 0);
const groupStatus = (g: Order[]): OrderStatus => FLOW[Math.min(...g.map((o) => FLOW.indexOf(o.status)))] ?? "PENDING";

// "Expires in 2 days", "Expires in 5 hours", "Expired"
const expiresIn = (date: string) => {
  const ms = new Date(date).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const hours = Math.floor(ms / 36e5), days = Math.ceil(ms / 864e5);
  return hours < 24 ? `Expires in ${Math.max(hours, 1)} hour${hours === 1 ? "" : "s"}` : `Expires in ${days} day${days === 1 ? "" : "s"}`;
};

const useMyOrders = () => {
  const { user } = useAuth();
  return useQuery({ queryKey: ["orders", "mine", user?.id], queryFn: () => getMyOrders(user!.id), enabled: !!user });
};

// Simple list: photo, name, "Expires in X days", and a button. Which products are watched is set by Production Staff.
export function ExpiryAlerts() {
  const { data: list } = useQuery({ queryKey: ["expiring"], queryFn: getExpiring });
  const { add } = useCart();
  const nav = useNavigate();
  const rows = Object.values((list || []).reduce<Record<number, NonNullable<typeof list>[number]>>((m, b) => (m[b.productId] ? m : { ...m, [b.productId]: b }), {}));
  const orderNow = (p: Product) => { add(p); nav({ to: "/customer/checkout" }); };
  return (
    <Page icon="alert" title="Expiry Alerts" subtitle="Products that are close to their best-before date. Grab them while they are fresh.">
      {list && !rows.length && <Empty text="No products are close to expiring right now." />}
      <div className="w-full max-w-full space-y-3 overflow-hidden">
        {rows.map((b) => {
          const p = b.product!;
          const buy = p.status === "MARKET_READY" && p.stock > 0;
          return (
            <div key={b.id} className="card flex w-full max-w-full items-center gap-4 overflow-hidden p-4! transition-all duration-300 hover:scale-[1.01] hover:shadow-lift">
              <ProductImg src={p.imageUrl} alt={p.name} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1"><p className="truncate text-base font-medium">{p.name}</p><p className="text-sm font-medium text-warning">{expiresIn(b.expDate)}</p></div>
              {buy ? <button className="btn-gold shrink-0 px-3" onClick={() => orderNow(p)}>Order Now</button> : <Link to="/shop" search={{ product: p.id }} className="btn-ghost shrink-0 px-3">View Product</Link>}
            </div>
          );
        })}
      </div>
    </Page>
  );
}

export function CustomerDashboard() {
  const { data: orders, refetch } = useMyOrders();
  const [open, setOpen] = useState<string | null>(null);
  const active = (orders || []).filter((o) => o.status !== "COMPLETED");
  const groups = groupByCode(active);
  const current = open ? groupByCode(orders || []).find((g) => g[0]?.code === open) : undefined;
  return (
    <div className="space-y-8">
      <Page icon="dashboard" title="My Dashboard" subtitle="Your active orders and freshness alerts."
        action={<div className="flex flex-wrap gap-2"><Link to="/shop" className="btn-gold px-3 py-1.5 text-xs">Shop products</Link><Link to="/customer/history" className="btn-ghost px-3 py-1.5 text-xs">Order history</Link><Link to="/profile" className="btn-ghost px-3 py-1.5 text-xs">My profile</Link></div>}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          <Stat icon="clipboard" label="Active orders" value={groups.length} to="/customer/orders" />
          <Stat icon="check" label="Ready for pickup" value={groups.filter((g) => groupStatus(g) === "READY").length} to="/customer/orders" />
          <Stat icon="clock" label="Pre-orders" value={active.filter((o) => o.type === "PRE_ORDER").length} to="/customer/orders" />
          <Stat icon="receipt" label="Completed orders" value={groupByCode((orders || []).filter((o) => o.status === "COMPLETED")).length} to="/customer/history" />
        </div>
        <h2 className="pt-2 text-lg font-semibold text-forest">Your pickup codes</h2>
        {orders && !groups.length ? <Empty text="No active orders. Visit the shop to place one." /> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {groups.map((g) => (
              <button key={g[0]!.code} type="button" onClick={() => setOpen(g[0]!.code)} className="card lift space-y-3 text-left">
                <div className="flex items-center justify-between gap-2"><span className="text-lg font-semibold tracking-widest text-forest">{g[0]!.code}</span><Badge value={groupStatus(g)} /></div>
                <p className="truncate text-sm text-muted-foreground">{g.map((o) => `${o.quantity} x ${o.product.name}`).join(", ")}</p>
                <Tracker status={groupStatus(g)} />
                <div className="flex items-center justify-between text-sm"><span className="font-semibold">{peso(groupTotal(g))}</span><span className="text-xs text-forest underline">View details</span></div>
              </button>
            ))}
          </div>
        )}
      </Page>
      <ExpiryAlerts />
      {current && <OrderDetailModal orders={current} mode="customer" onClose={() => setOpen(null)} onChanged={() => refetch()} />}
    </div>
  );
}

// Active orders with status tracking. Click a row for the full breakdown or to cancel.
export function MyOrders() {
  const { data: all, refetch } = useMyOrders();
  const [open, setOpen] = useState<string | null>(null);
  const orders = (all || []).filter((o) => o.status !== "COMPLETED");
  const current = open ? groupByCode(all || []).find((g) => g[0]?.code === open) : undefined;
  return (
    <Page icon="clipboard" title="My Orders" subtitle="Tap an order to see its details or cancel it while it is pending. Finished orders are in Order History."
      action={<Link to="/customer/history" className="btn-ghost px-3 py-1.5 text-xs">Order history</Link>}>
      {all && !orders.length ? <Empty text="No active orders. Visit the shop to place one." /> : (
        <Table head={["Pickup code", "Product", "Qty", "Type", "Status", "Progress", "Date"]}>
          {orders.map((o) => (
            <tr key={o.id} className="cursor-pointer transition hover:bg-muted" onClick={() => setOpen(o.code)}>
              <td className="td font-medium tracking-wider text-forest">{o.code}</td><td className="td">{o.product.name}</td><td className="td">{o.quantity}</td>
              <td className="td"><Badge value={o.type} /></td><td className="td"><Badge value={o.status} /></td><td className="td"><Tracker status={o.status} /></td>
              <td className="td">{new Date(o.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </Table>
      )}
      {current && <OrderDetailModal orders={current} mode="customer" onClose={() => setOpen(null)} onChanged={() => refetch()} />}
    </Page>
  );
}

// Completed orders, with the option to leave a review
export function OrderHistory() {
  const { user } = useAuth();
  const { data: all } = useMyOrders();
  const reviewsQ = useQuery({ queryKey: ["reviews", "mine", user?.id], queryFn: () => getMyReviews(user!.id), enabled: !!user });
  const reviews = Object.fromEntries((reviewsQ.data || []).map((x) => [x.productId, x]));
  const [target, setTarget] = useState<Product | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [f, setF] = useState({ rating: 5, comment: "" });
  const [msg, setMsg] = useState({ text: "", error: false });
  const orders = (all || []).filter((o) => o.status === "COMPLETED");
  const current = open ? groupByCode(all || []).find((g) => g[0]?.code === open) : undefined;

  const openReview = (o: Order) => { setTarget(o.product); setF({ rating: reviews[o.productId]?.rating || 5, comment: reviews[o.productId]?.comment || "" }); setMsg({ text: "", error: false }); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try { await addReview(target!.id, f.rating, f.comment); setTarget(null); reviewsQ.refetch(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };

  return (
    <Page icon="receipt" title="Order History" subtitle="Your completed orders. Tap a row for details, and tell others what you think of the products.">
      {all && !orders.length ? <Empty text="No completed orders yet." /> : (
        <Table head={["Date", "Pickup code", "Product", "Qty", "Total", "Review"]}>
          {orders.map((o) => {
            const r = reviews[o.productId];
            return (
              <tr key={o.id} className="cursor-pointer transition hover:bg-muted" onClick={() => setOpen(o.code)}>
                <td className="td">{new Date(o.completedAt || o.createdAt).toLocaleDateString()}</td><td className="td font-medium tracking-wider text-forest">{o.code}</td>
                <td className="td">{o.product.name}</td><td className="td">{o.quantity}</td><td className="td whitespace-nowrap">{peso(o.product.price * o.quantity)}</td>
                <td className="td whitespace-nowrap" onClick={(e) => e.stopPropagation()}>{r ? <button className="flex items-center gap-2 text-xs text-forest underline" onClick={() => openReview(o)}><Stars value={r.rating} size={12} />Edit</button> : <button className="btn-gold px-3 py-1 text-xs" onClick={() => openReview(o)}>Leave a review</button>}</td>
              </tr>
            );
          })}
        </Table>
      )}
      {current && <OrderDetailModal orders={current} mode="customer" onClose={() => setOpen(null)} />}
      {target && (
        <Modal title={`Review: ${target.name}`} onClose={() => setTarget(null)}>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm text-muted-foreground">Rating
              <select className="input mt-1" value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}</select>
            </label>
            <textarea className="input" rows={3} required maxLength={500} placeholder="What did you think? (taste, packaging, value)" aria-label="Review" value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} />
            <Msg {...msg} />
            <button className="btn-gold w-full">Save review</button>
          </form>
        </Modal>
      )}
    </Page>
  );
}
