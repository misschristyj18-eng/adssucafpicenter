import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getExpiring, getMyOrders, getMyReviews } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { useWishlist } from "@/lib/wishlist";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useProducts } from "@/lib/hooks";
import { lineTotal, reorderItems, TRACK_STEPS, trackStep } from "@/lib/rules";
import Icon from "@/components/app/Icon";
import BackButton from "@/components/app/BackButton";
import BrandLogo from "@/components/app/BrandLogo";
import type { Order, OrderStatus, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import OrderDetailModal, { FLOW } from "@/components/app/OrderDetailModal";
import { ReviewForm } from "@/components/app/ProductModal";
import WishlistHeart from "@/components/app/WishlistHeart";
import { Page, Table, Badge, Banner, Empty, Stat, Modal, Msg, Stars, ProductImg, PayTag, Loading, StatusTag, peso } from "@/components/app/ui";

const Tracker = ({ status }: { status: OrderStatus }) => (
  <div className="flex items-center gap-1">{FLOW.map((s, i) => <span key={s} className={cn("h-1.5 w-6 rounded-full", i <= FLOW.indexOf(status) ? "bg-forest" : "bg-border")} title={s} />)}</div>
);
// Visual order tracking: Pending -> Processing -> Ready for Pickup
export function OrderProgress({ status }: { status: OrderStatus }) {
  const at = trackStep(status);
  const pct = (at / (TRACK_STEPS.length - 1)) * 100;
  return (
    <div className="space-y-1.5" aria-label={`Order progress: ${TRACK_STEPS[at]?.label}`}>
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-border" role="progressbar" aria-valuemin={1} aria-valuemax={TRACK_STEPS.length} aria-valuenow={at + 1}>
        <div className="h-full rounded-full bg-forest transition-all duration-700" style={{ width: `${Math.max(pct, 6)}%` }} />
      </div>
      <ol className="grid grid-cols-3 text-[11px] leading-tight">
        {TRACK_STEPS.map((s, i) => (
          <li key={s.status} className={cn("flex items-center gap-1", i === 1 && "justify-center text-center", i === 2 && "justify-end text-right", i <= at ? "font-semibold text-forest" : "text-muted-foreground")}>
            {i < at && <Icon name="tick" size={11} />}{s.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

// One group per pickup code (a checkout can contain several products)
export const groupByCode = (orders: Order[]) => Object.values(orders.reduce<Record<string, Order[]>>((m, o) => { (m[o.code] ||= []).push(o); return m; }, {}));
const groupTotal = (g: Order[]) => g.reduce((s, o) => s + lineTotal(o), 0);
const groupDiscount = (g: Order[]) => g.reduce((s, o) => s + o.discountAmount, 0);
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
  const { data: list, isLoading } = useQuery({ queryKey: ["expiring"], queryFn: getExpiring });
  const { add } = useCart();
  const nav = useNavigate();
  const rows = Object.values((list || []).reduce<Record<number, NonNullable<typeof list>[number]>>((m, b) => (m[b.productId] ? m : { ...m, [b.productId]: b }), {}));
  const orderNow = (p: Product) => { add(p); nav({ to: "/customer/checkout" }); };
  return (
    <Page icon="alert" title="Expiry Alerts" subtitle="Products that are close to their best-before date. Grab them while they are fresh.">
      <Banner tone="warning"><span aria-hidden="true">⚠️</span><span>Please order or consume before the best-before date.</span></Banner>
      {isLoading && <Loading text="Checking best-before dates..." />}
      {list && !rows.length && <Empty icon="check" text="No products are close to expiring right now." action={{ to: "/shop", label: "Browse products" }} />}
      <div className="w-full max-w-full space-y-3 overflow-hidden">
        {rows.map((b) => {
          const p = b.product!;
          const buy = p.status === "MARKET_READY" && p.stock > 0;
          return (
            <div key={b.id} className="card flex w-full max-w-full items-center gap-4 overflow-hidden p-4! transition-all duration-300 hover:scale-[1.01] hover:shadow-lift">
              <ProductImg src={p.imageUrl} alt={p.name} className="h-16 w-16 shrink-0 rounded-lg border border-border p-1" />
              <div className="min-w-0 flex-1"><p className="line-clamp-2 text-base font-medium leading-snug">{p.name}</p><p className="text-sm font-medium text-warning">{expiresIn(b.expDate)}</p></div>
              {buy ? <button className="btn-gold shrink-0 px-3" onClick={() => orderNow(p)}>Order Now</button> : <Link to="/shop" search={{ product: p.id }} className="btn-ghost shrink-0 px-3">View Product</Link>}
            </div>
          );
        })}
      </div>
    </Page>
  );
}

export function CustomerDashboard() {
  const { data: orders, refetch, isLoading } = useMyOrders();
  const [open, setOpen] = useState<string | null>(null);
  const active = (orders || []).filter((o) => o.status !== "COMPLETED");
  const groups = groupByCode(active);
  const current = open ? groupByCode(orders || []).find((g) => g[0]?.code === open) : undefined;
  return (
    <div className="space-y-8">
      <Page icon="dashboard" title="My Dashboard" subtitle="Your active orders and freshness alerts."
        action={<div className="flex flex-wrap gap-2"><Link to="/shop" className="btn-gold px-3 py-1.5 text-xs">Shop products</Link><Link to="/customer/history" className="btn-ghost px-3 py-1.5 text-xs">Order history</Link><Link to="/customer/wishlist" className="btn-ghost px-3 py-1.5 text-xs">My Wishlist</Link><Link to="/profile" className="btn-ghost px-3 py-1.5 text-xs">My profile</Link></div>}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          <Stat icon="clipboard" label="Active orders" value={groups.length} to="/customer/orders" />
          <Stat icon="check" label="Ready for pickup" value={groups.filter((g) => groupStatus(g) === "READY").length} to="/customer/orders" />
          <Stat icon="clock" label="Pre-orders" value={active.filter((o) => o.type === "PRE_ORDER").length} to="/customer/orders" />
          <Stat icon="receipt" label="Completed orders" value={groupByCode((orders || []).filter((o) => o.status === "COMPLETED")).length} to="/customer/history" />
        </div>
        <h2 className="pt-2 text-lg font-semibold text-forest">Your pickup codes</h2>
        {isLoading ? <Loading text="Loading your orders..." /> : orders && !groups.length ? <Empty icon="cart" text="No active orders yet. Browse our products!" action={{ to: "/shop", label: "Go to the Shop" }} /> : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {groups.map((g) => (
              <button key={g[0]!.code} type="button" onClick={() => setOpen(g[0]!.code)} className="card lift space-y-3 text-left">
                <div className="flex items-center justify-between gap-2"><span className="text-lg font-semibold tracking-widest text-forest">{g[0]!.code}</span><Badge value={groupStatus(g)} /></div>
                <p className="truncate text-sm text-muted-foreground">{g.map((o) => `${o.quantity} x ${o.product.name}`).join(", ")}</p>
                <OrderProgress status={groupStatus(g)} />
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
  const { data: all, refetch, isLoading } = useMyOrders();
  const [open, setOpen] = useState<string | null>(null);
  const orders = (all || []).filter((o) => o.status !== "COMPLETED");
  const current = open ? groupByCode(all || []).find((g) => g[0]?.code === open) : undefined;
  return (
    <Page icon="clipboard" title="My Orders" subtitle="Tap an order to see its details or cancel it while it is pending. Finished orders are in Order History."
      action={<Link to="/customer/history" className="btn-ghost px-3 py-1.5 text-xs">Order history</Link>}>
      {isLoading ? <Loading text="Loading your orders..." /> : all && !orders.length ? <Empty icon="clipboard" text="No active orders. Browse our products and place one!" action={{ to: "/shop", label: "Go to the Shop" }} /> : (
        <Table head={["Pickup code", "Product", "Qty", "Type", "Payment", "Status", "Progress", "Date"]}>
          {orders.map((o) => (
            <tr key={o.id} className="cursor-pointer transition hover:bg-muted" onClick={() => setOpen(o.code)}>
              <td className="td font-medium tracking-wider text-forest">{o.code}</td><td className="td">{o.product.name}</td><td className="td">{o.quantity}</td>
              <td className="td"><Badge value={o.type} /></td><td className="td"><PayTag method={o.paymentMethod} status={o.paymentStatus} /></td><td className="td"><Badge value={o.status} /></td><td className="td"><Tracker status={o.status} /></td>
              <td className="td whitespace-nowrap">{fmtDate(o.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      {current && <OrderDetailModal orders={current} mode="customer" onClose={() => setOpen(null)} onChanged={() => refetch()} />}
    </Page>
  );
}

// Completed orders: download a receipt, order the same items again, and review products
export function OrderHistory() {
  const { user } = useAuth();
  const { data: all, isLoading } = useMyOrders();
  const { data: catalog = [] } = useProducts();
  const { addMany } = useCart();
  const nav = useNavigate();
  const reviewsQ = useQuery({ queryKey: ["reviews", "mine", user?.id], queryFn: () => getMyReviews(user!.id), enabled: !!user });
  const reviews = Object.fromEntries((reviewsQ.data || []).map((x) => [x.productId, x]));
  const [target, setTarget] = useState<Product | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState({ text: "", error: false });
  const groups = groupByCode((all || []).filter((o) => o.status === "COMPLETED"));
  const current = open ? groupByCode(all || []).find((g) => g[0]?.code === open) : undefined;

  const openReview = (o: Order) => setTarget(o.product);
  const orderAgain = (g: Order[]) => {
    const { items, skipped } = reorderItems(g, catalog);
    if (!items.length) { setNote({ text: `${skipped.join(", ")} ${skipped.length === 1 ? "is" : "are"} not available right now. Try a pre-order instead.`, error: true }); return; }
    addMany(items);
    if (skipped.length) setNote({ text: `Added to cart. Not available right now: ${skipped.join(", ")}.`, error: false });
    nav({ to: "/customer/checkout" });
  };

  return (
    <Page back icon="receipt" title="Order History" subtitle="Your completed orders. Download a receipt, order the same items again, or review the products.">
      <Msg {...note} />
      {isLoading ? <Loading text="Loading your order history..." /> : all && !groups.length ? <Empty icon="receipt" text="No completed orders yet. Orders appear here after you pick them up." action={{ to: "/shop", label: "Browse products" }} /> : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {groups.map((g) => {
            const first = g[0]!;
            return (
              <article key={first.code} className="card flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <button type="button" onClick={() => setOpen(first.code)} className="min-w-0 text-left">
                    <span className="block text-lg font-semibold tracking-widest text-forest">{first.code}</span>
                    <span className="block text-xs text-muted-foreground">{fmtDate(first.completedAt || first.createdAt)} · tap for details</span>
                  </button>
                  <PayTag method={first.paymentMethod} status={first.paymentStatus} />
                </div>
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {g.map((o) => {
                    const r = reviews[o.productId];
                    return (
                      <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-2 text-sm">
                        <span className="min-w-0 flex-1 break-words">{o.quantity} x {o.product.name}<span className="block text-xs text-muted-foreground">{peso(o.product.price * o.quantity)}</span></span>
                        {r ? <button className="flex shrink-0 items-center gap-2 text-xs text-forest underline" onClick={() => openReview(o)}><Stars value={r.rating} size={12} />Edit review</button> : <button className="btn-ghost shrink-0 px-2 py-1 text-xs" onClick={() => openReview(o)}>Leave a review</button>}
                      </li>
                    );
                  })}
                </ul>
                {groupDiscount(g) > 0 && <p className="flex justify-between text-sm text-success"><span>Promo {first.voucherCode}</span><span>-{peso(groupDiscount(g))}</span></p>}
                <p className="flex justify-between font-semibold"><span>Total</span><span className="text-forest">{peso(groupTotal(g))}</span></p>
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/customer/receipt/$code" params={{ code: first.code }} className="btn-ghost"><Icon name="download" size={16} />Download Receipt</Link>
                  <button type="button" className="btn-gold" onClick={() => orderAgain(g)}><Icon name="cart" size={16} />Order Again</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {current && <OrderDetailModal orders={current} mode="customer" onClose={() => setOpen(null)} />}
      {target && (
        <Modal title={`Review: ${target.name}`} onClose={() => setTarget(null)}>
          <ReviewForm productId={target.id} initial={reviews[target.id]} onSaved={() => { reviewsQ.refetch(); setTarget(null); }} />
        </Modal>
      )}
    </Page>
  );
}

// Printable receipt for one pickup code
export function Receipt({ code }: { code: string }) {
  const { user } = useAuth();
  const { data: all } = useMyOrders();
  const g = (all || []).filter((o) => o.code === code);
  useEffect(() => { document.title = `Receipt ${code} | ADSSU CAFPI`; }, [code]);
  if (!all) return <Loading text="Loading receipt..." />;
  if (!g.length) return <Page back icon="receipt" title="Receipt not found"><Empty text="We could not find an order with that pickup code." /></Page>;
  const first = g[0]!;
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <BackButton className="-ml-3" />
        <button type="button" className="btn-gold" onClick={() => window.print()}><Icon name="download" size={16} />Print / Save as PDF</button>
      </div>
      <section className="card mx-auto max-w-lg space-y-4 print:border-0 print:shadow-none">
        <header className="flex items-center gap-3 border-b border-border pb-3">
          <BrandLogo size="receipt" />
          <div className="min-w-0"><p className="font-bold text-forest">ADSSU CAFPI Business Center</p><p className="text-xs text-muted-foreground">Agusan del Sur State University · Official order receipt</p></div>
        </header>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-xs text-muted-foreground">Pickup code</dt><dd className="font-semibold tracking-wider">{first.code}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Date</dt><dd>{fmtDateTime(first.completedAt || first.createdAt)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Customer</dt><dd className="break-words">{user?.name || first.customerName}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Payment</dt><dd>{first.paymentMethod === "GCash" ? "GCash (mock)" : "Cash on Pickup"} · {first.paymentStatus}</dd></div>
        </dl>
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pr-2 text-left font-medium">Item</th><th className="whitespace-nowrap px-2 py-2 text-right font-medium">Qty</th>
                <th className="whitespace-nowrap px-2 py-2 text-right font-medium">Price</th><th className="whitespace-nowrap py-2 pl-2 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {g.map((o) => (
                <tr key={o.id} className="border-b border-border align-top">
                  <td className="break-words py-2 pr-2">{o.product.name}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{o.quantity}</td>
                  <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">{peso(o.product.price)}</td>
                  <td className="whitespace-nowrap py-2 pl-2 text-right tabular-nums">{peso(o.product.price * o.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {groupDiscount(g) > 0 && <p className="flex justify-between gap-4 text-sm text-success"><span>Promo {first.voucherCode}</span><span className="tabular-nums">-{peso(groupDiscount(g))}</span></p>}
        <p className="flex justify-between gap-4 text-base font-semibold"><span>Total</span><span className="tabular-nums text-forest">{peso(groupTotal(g))}</span></p>
        <p className="text-center text-xs text-muted-foreground">Thank you for supporting local farmers. From Local Farms to Your Table.</p>
      </section>
    </div>
  );
}

// My Wishlist: saved products, with Move to Cart
export function MyWishlist() {
  const { data: products, isLoading } = useProducts();
  const wishlist = useWishlist();
  const { add } = useCart();
  const [note, setNote] = useState({ text: "", error: false });
  const saved = (products || []).filter((p) => wishlist.has(p.id));
  const moveToCart = async (p: Product) => {
    if (p.status !== "MARKET_READY" || p.stock <= 0) { setNote({ text: `${p.name} is not available right now. You can pre-order it instead.`, error: true }); return; }
    add(p); await wishlist.toggle(p.id);
    setNote({ text: `${p.name} moved to your cart.`, error: false });
  };
  return (
    <Page back icon="heart" title="My Wishlist" subtitle="Products you saved. Move them to your cart when you are ready."
      action={<Link to="/customer/checkout" className="btn-gold px-3 py-1.5 text-xs"><Icon name="cart" size={14} />Go to cart</Link>}>
      <Msg {...note} />
      {isLoading || wishlist.isLoading ? <Loading text="Loading your wishlist..." /> : !saved.length ? <Empty icon="heart" text="Your wishlist is empty. Tap the heart on any product to save it here." action={{ to: "/shop", label: "Browse our products" }} /> : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((p) => {
            const buy = p.status === "MARKET_READY" && p.stock > 0;
            return (
              <article key={p.id} className="card flex min-w-0 flex-col gap-3 p-3!">
                <div className="relative">
                  <ProductImg src={p.imageUrl} alt={p.name} className="h-48 w-full rounded-lg border border-border" />
                  <WishlistHeart saved onToggle={() => void wishlist.toggle(p.id)} name={p.name} className="absolute right-2 top-2" />
                </div>
                <StatusTag status={p.status} />
                <p className="line-clamp-2 font-medium leading-snug">{p.name}</p>
                <div className="flex items-center justify-between text-sm"><b className="text-forest">{peso(p.price)}</b><span className={buy ? "text-muted-foreground" : "text-destructive"}>{buy ? `${p.stock} left` : "Not available now"}</span></div>
                <div className="mt-auto grid grid-cols-2 gap-2">
                  <button type="button" className="btn-gold" onClick={() => moveToCart(p)} disabled={!buy}><Icon name="cart" size={16} />Move to Cart</button>
                  {buy
                    ? <button type="button" className="btn-ghost" onClick={() => void wishlist.toggle(p.id)}>Remove</button>
                    : <Link to="/customer/preorder" search={{ product: p.id }} className="btn-green">Pre-Order</Link>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Page>
  );
}
