import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useCart } from "@/lib/cart";
import { dashPath, useAuth } from "@/lib/auth";
import { useProducts } from "@/lib/hooks";
import { useWishlist } from "@/lib/wishlist";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "@/components/app/Icon";
import BackButton from "@/components/app/BackButton";
import ProductCard, { type Wish } from "@/components/app/ProductCard";
import ProductModal, { type ShopMode } from "@/components/app/ProductModal";
import { ProductImg, peso, Empty, Modal, Loading } from "@/components/app/ui";

function CartBody({ onGo }: { onGo: () => void }) {
  const { items, setQty, remove, total } = useCart();
  return (
    <div className="flex h-full flex-col">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="cart" circle size={26} />Your Cart</h3>
      <div className="flex-1 space-y-3 overflow-y-auto">
        {!items.length && (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <Icon name="cart" circle size={40} />Your cart is empty. Browse our products!
          </div>
        )}
        {items.map(({ product, qty }) => (
          <div key={product.id} className="flex items-center gap-2">
            <ProductImg src={product.imageUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-border p-1" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{product.name}</p>
              <p className="text-xs text-muted-foreground">{peso(product.price)}</p>
              <div className="mt-1 flex items-center gap-1">
                <button className="btn-ghost px-1.5 py-1" onClick={() => setQty(product.id, qty - 1)} aria-label="Less"><Icon name="minus" size={12} /></button>
                <span className="w-6 text-center text-xs">{qty}</span>
                <button className="btn-ghost px-1.5 py-1" onClick={() => setQty(product.id, qty + 1)} aria-label="More"><Icon name="plus" size={12} /></button>
                <button className="ml-2 text-xs text-destructive" onClick={() => remove(product.id)}>Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 border-t border-border pt-3">
        <div className="mb-2 flex justify-between text-sm font-semibold"><span>Total</span><span>{peso(total)}</span></div>
        <button className="btn-gold w-full" disabled={!items.length} onClick={onGo}>Checkout / Place Order</button>
      </div>
    </div>
  );
}

const SORTERS: Record<string, (a: Product, b: Product) => number> = {
  featured: (a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id, popular: (a, b) => b.popularity - a.popularity,
  low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name),
};
const AVAIL: Record<string, (p: Product) => boolean> = { all: () => true, stock: (p) => p.stock > 0, ready: (p) => p.status === "MARKET_READY", pre: (p) => p.status !== "MARKET_READY" || p.stock === 0 };

export default function PublicShop() {
  const { user } = useAuth();
  const { add, count } = useCart();
  const nav = useNavigate();
  const search = useSearch({ strict: false }) as { category?: string; product?: number };
  const { data: products = [], isLoading } = useProducts();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("featured");
  const [avail, setAvail] = useState("all");
  const [open, setOpen] = useState<Product | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [prompt, setPrompt] = useState(false);
  const wishlist = useWishlist();
  const cat = search.category || "All";
  const setCat = (c: string) => nav({ to: "/shop", search: c === "All" ? {} : { category: c } });

  // guest: must log in first | customer: normal shopping | msme: asks for bulk quotes | others: browse only
  const mode: ShopMode = !user ? "guest" : user.role === "CUSTOMER" ? "customer" : user.role === "MSME" ? "msme" : "other";

  useEffect(() => {
    if (search.product && products.length) setOpen(products.find((p) => p.id === Number(search.product)) || null);
  }, [search.product, products]);

  const addToCart = (p: Product) => { if (!user) return setPrompt(true); add(p); };
  const checkout = () => { if (!user) return setPrompt(true); setDrawer(false); nav({ to: "/customer/checkout" }); };
  const cardAction = mode === "msme" ? { label: "Request Bulk Quote", run: (p: Product) => nav({ to: "/msme/bulk", search: { product: p.id } }) } : mode === "other" ? null : { label: "Add to Cart", run: addToCart };

  // Heart: customers save to their wishlist; visitors are asked to log in first
  const wishFor = (p: Product): Wish | undefined =>
    mode === "customer" ? { saved: wishlist.has(p.id), toggle: () => void wishlist.toggle(p.id) } : mode === "guest" ? { saved: false, toggle: () => setPrompt(true) } : undefined;
  const cats = useMemo(() => ["All", ...new Set(products.map((p) => p.category))], [products]);
  const shown = products.filter((p) => (cat === "All" || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()) && (AVAIL[avail] ?? AVAIL["all"]!)(p)).sort(SORTERS[sort] ?? SORTERS["featured"]);
  const showCart = mode === "customer";
  const closeModal = () => { setOpen(null); if (search.product) nav({ to: "/shop", search: cat === "All" ? {} : { category: cat }, replace: true }); };

  return (
    <div className="space-y-4">
      {mode === "customer" && (
        <div className="card flex flex-wrap items-center gap-3 border-l-4 border-l-gold">
          <Icon name="user" circle size={40} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-forest">Welcome back, {user!.name.split(" ")[0]}!</p>
            <p className="text-sm text-muted-foreground">What would you like to order today?</p>
          </div>
          <Link to="/customer/checkout" className="btn-green relative px-3 py-1.5 text-xs" aria-label="Open cart">
            <Icon name="cart" size={14} />Cart
            {count > 0 && <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-gold px-1 text-center text-[11px] font-bold leading-5 text-forest-dark">{count}</span>}
          </Link>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <BackButton className="-ml-3" />
        {user && <Link to={dashPath(user.role) as "/"} className="btn-green px-3 py-1.5 text-xs"><Icon name="dashboard" size={14} />Dashboard</Link>}
      </div>
      <div className="flex gap-4">
        <div className="min-w-0 flex-1 space-y-4">
          <div className="card space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1"><span className="pointer-events-none absolute left-3 top-2.5 text-muted-foreground"><Icon name="search" size={16} /></span><input className="input pl-9!" placeholder="Search products..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" /></div>
              {showCart && <button className="btn-ghost gap-1 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open cart"><Icon name="cart" size={18} />{count > 0 && <span className="text-xs font-semibold text-forest">{count}</span>}</button>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
                <option value="featured">Sort: Featured</option><option value="popular">Sort: Most popular</option><option value="low">Sort: Price low to high</option><option value="high">Sort: Price high to low</option><option value="name">Sort: Name A to Z</option>
              </select>
              <select className="input" value={avail} onChange={(e) => setAvail(e.target.value)} aria-label="Filter availability">
                <option value="all">All availability</option><option value="stock">In stock</option><option value="ready">Market-ready</option><option value="pre">Pre-order only</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => <button key={c} onClick={() => setCat(c)} className={cat === c ? "pill-active" : "pill"}>{c}</button>)}
            </div>
          </div>
          {mode === "msme" && <p className="rounded-lg bg-success-soft p-3 text-sm text-success">Browsing as an MSME partner. Use "Request Bulk Quote" on any product to ask for a price for large quantities.</p>}
          {mode === "other" && <p className="rounded-lg bg-secondary p-3 text-sm text-muted-foreground">You are browsing the shop as {user!.role.replace("_", " ")}. Ordering is for customer accounts.</p>}
          {isLoading ? <Loading text="Loading products..." /> : !shown.length ? <Empty icon="search" text="No products match your filters. Try another category or clear the search." /> : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {shown.map((p) => <ProductCard key={p.id} product={p} onView={setOpen} onAction={cardAction?.run} actionLabel={cardAction?.label} secondaryLabel={mode === "guest" || mode === "customer" ? "View / Pre-Order" : "View details"} wish={wishFor(p)} />)}
            </div>
          )}
        </div>
        {showCart && <aside className="card sticky top-20 hidden h-[calc(100vh-8rem)] w-72 shrink-0 lg:block"><CartBody onGo={checkout} /></aside>}
      </div>

      {showCart && count > 0 && <button className={cn("btn-gold fixed bottom-4 right-4 z-30 rounded-full px-4 py-3 shadow-lg lg:hidden")} onClick={() => setDrawer(true)} aria-label="Open cart"><Icon name="cart" size={18} />{count}</button>}
      {drawer && (
        <div className="fixed inset-0 z-50 bg-overlay lg:hidden" onClick={() => setDrawer(false)}>
          <div className="absolute inset-x-0 bottom-0 h-[70vh] rounded-t-2xl bg-card p-4" onClick={(e) => e.stopPropagation()}><CartBody onGo={checkout} /></div>
        </div>
      )}
      {open && <ProductModal product={open} all={products} mode={mode} wish={wishFor(open)} onAdd={(p) => { addToCart(p); if (user) closeModal(); }} onLogin={() => setPrompt(true)} onOpen={setOpen} onClose={closeModal} />}
      {prompt && (
        <Modal title="Please log in" onClose={() => setPrompt(false)}>
          <p className="mb-4 text-sm text-muted-foreground">You can browse freely, but adding to the cart, saving to a wishlist, checking out, and pre-ordering need a customer account.</p>
          <div className="flex gap-2">
            <Link to="/login" search={{ from: "/shop" }} className="btn-gold flex-1">Login</Link>
            <Link to="/register" search={{ from: "/shop" }} className="btn-green flex-1">Register</Link>
          </div>
        </Modal>
      )}
    </div>
  );
}
