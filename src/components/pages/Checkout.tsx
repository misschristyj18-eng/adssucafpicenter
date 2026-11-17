import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { checkVoucher, createOrder, errMsg, getMyOrders } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { discountFor, lineTotal } from "@/lib/rules";
import type { OrderType, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "@/components/app/Icon";
import { Page, peso, Msg, Empty, Loading, PayTag } from "@/components/app/ui";

const METHODS: { id: PaymentMethod; title: string; note: string; icon: string }[] = [
  { id: "Cash", title: "Cash on Pickup", note: "Pay at the Business Center when you claim your order.", icon: "dollar" },
  { id: "GCash", title: "GCash (Mock)", note: "Prototype only. No real money is charged.", icon: "phone" },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Checkout() {
  const { items, total, clear } = useCart();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [type, setType] = useState<OrderType>("REGULAR");
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"form" | "processing" | "paid">("form");
  const [code, setCode] = useState("");
  const [promo, setPromo] = useState<{ code: string; percent: number } | null>(null);
  const [promoMsg, setPromoMsg] = useState({ text: "", error: false });
  const [checking, setChecking] = useState(false);

  const discount = promo ? discountFor(items.map((i) => ({ price: i.product.price, qty: i.qty })), promo.percent) : 0;
  const finalTotal = Math.max(0, Math.round((total - discount) * 100) / 100);

  const applyPromo = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true);
    try { const v = await checkVoucher(code); setPromo(v); setPromoMsg({ text: `${v.code} applied: ${v.percent}% off.`, error: false }); }
    catch (x) { setPromo(null); setPromoMsg({ text: errMsg(x), error: true }); }
    setChecking(false);
  };
  const removePromo = () => { setPromo(null); setCode(""); setPromoMsg({ text: "", error: false }); };

  const place = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    try {
      if (method === "GCash") {
        // Mock gateway: 2-second "Processing..." screen, then "Payment Successful"
        setStage("processing");
        await wait(2000);
      }
      const orderCode = await createOrder(items.map((i) => ({ productId: i.product.id, quantity: i.qty })), type, method, promo?.code ?? null);
      if (method === "GCash") { setStage("paid"); await wait(1200); }
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      // Go to the Order Success page first, then empty the cart
      await nav({ to: "/customer/success/$code", params: { code: orderCode }, replace: true });
      clear();
    } catch (e) {
      const m = errMsg(e);
      if (/promo code/i.test(m)) setPromo(null);
      setErr(m); setStage("form"); setBusy(false);
    }
  };

  if (stage !== "form") return (
    <Page title="GCash Payment" icon="phone" subtitle="Prototype payment screen. No real money is charged.">
      <div className="card mx-auto flex max-w-sm flex-col items-center gap-4 py-10 text-center" role="status" aria-live="polite">
        {stage === "processing" ? (
          <>
            <span className="h-12 w-12 animate-spin rounded-full border-4 border-info/20 border-t-info" aria-hidden="true" />
            <p className="text-lg font-semibold text-info">Processing...</p>
            <p className="text-sm text-muted-foreground">Confirming {peso(finalTotal)} with GCash</p>
          </>
        ) : (
          <>
            <Icon name="check" circle size={56} />
            <p className="text-lg font-semibold text-success">Payment Successful</p>
            <p className="text-sm text-muted-foreground">Generating your pickup code...</p>
          </>
        )}
      </div>
    </Page>
  );

  if (!items.length) return (
    <Page back title="Checkout" icon="cart" subtitle="Review your items, choose how to pay, then claim your order at the Business Center.">
      <Empty icon="cart" text="Your cart is empty. Browse our products!" action={{ to: "/shop", label: "Go to the Shop" }} />
    </Page>
  );

  return (
    <Page back title="Checkout" icon="cart" subtitle="Review your items, choose how to pay, then claim your order at the Business Center.">
      <div className="card space-y-3">
        <h2 className="text-sm font-semibold text-forest">1. Your items</h2>
        {items.map(({ product, qty }) => (
          <div key={product.id} className="flex justify-between gap-2 text-sm"><span className="min-w-0 break-words">{product.name} x {qty}</span><span className="shrink-0">{peso(product.price * qty)}</span></div>
        ))}
        <div className="space-y-1 border-t border-border pt-2 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span className={cn(promo && "text-muted-foreground line-through")}>{peso(total)}</span></div>
          {promo && <div className="flex justify-between text-success"><span>Promo {promo.code} ({promo.percent}% off)</span><span>-{peso(discount)}</span></div>}
          <div className="flex justify-between text-base font-semibold"><span>Total</span><span className="text-forest">{peso(finalTotal)}</span></div>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-1"><input type="radio" name="otype" className="accent-forest" checked={type === "REGULAR"} onChange={() => setType("REGULAR")} /> Regular order</label>
          <label className="flex items-center gap-1"><input type="radio" name="otype" className="accent-forest" checked={type === "PRE_ORDER"} onChange={() => setType("PRE_ORDER")} /> Pre-order (next batch)</label>
        </div>
      </div>
      <form onSubmit={applyPromo} className="card space-y-2">
        <h2 className="text-sm font-semibold text-forest">2. Promo Code</h2>
        <div className="flex gap-2">
          <input className="input min-w-0 flex-1 uppercase" placeholder="e.g. ADSSU10" aria-label="Promo Code" maxLength={20} value={code} disabled={!!promo} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} />
          {promo
            ? <button type="button" className="btn-ghost shrink-0" onClick={removePromo}>Remove</button>
            : <button className="btn-green shrink-0" disabled={checking || !code.trim()}>{checking ? "Checking..." : "Apply"}</button>}
        </div>
        <Msg {...promoMsg} />
      </form>
      <fieldset className="card space-y-3">
        <legend className="sr-only">Payment method</legend>
        <h2 className="text-sm font-semibold text-forest">3. Payment method</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {METHODS.map((m) => (
            <label key={m.id} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition", method === m.id ? "border-forest bg-success-soft" : "border-border hover:border-input")}>
              <input type="radio" name="payment" className="mt-1 accent-forest" checked={method === m.id} onChange={() => setMethod(m.id)} />
              <Icon name={m.icon} circle size={32} className="shrink-0" />
              <span className="min-w-0"><b className="block text-sm">{m.title}</b><span className="block text-xs text-muted-foreground">{m.note}</span></span>
            </label>
          ))}
        </div>
        <Msg text={err} error />
        <button className="btn-gold w-full sm:w-auto" disabled={busy} onClick={place}>{busy ? "Placing..." : method === "GCash" ? `Pay ${peso(finalTotal)} with GCash` : "Place Order"}</button>
      </fieldset>
    </Page>
  );
}

// Order Success page: the pickup code, how it was paid, and the total after any promo
export function OrderSuccess({ code }: { code: string }) {
  const { user } = useAuth();
  const { data: all, isLoading } = useQuery({ queryKey: ["orders", "mine", user?.id], queryFn: () => getMyOrders(user!.id), enabled: !!user });
  useEffect(() => { document.title = `Order ${code} placed | ADSSU CAFPI`; }, [code]);
  const g = (all || []).filter((o) => o.code === code);
  if (isLoading || !all) return <Loading text="Loading your order..." />;
  if (!g.length) return <Page back icon="receipt" title="Order not found"><Empty text="We could not find an order with that pickup code." action={{ to: "/customer/orders", label: "My Orders" }} /></Page>;
  const first = g[0]!;
  const discount = g.reduce((s, o) => s + o.discountAmount, 0);
  const total = g.reduce((s, o) => s + lineTotal(o), 0);
  return (
    <Page title="Order Placed" icon="check" subtitle="Show this pickup code at the Business Center to claim your order.">
      <div className="card mx-auto max-w-sm space-y-3 text-center">
        <Icon name="check" circle size={48} className="mx-auto" />
        <p className="text-xs text-muted-foreground">Your pickup code</p>
        <p className="text-3xl font-semibold tracking-widest text-forest">{first.code}</p>
        <div className="flex justify-center"><PayTag method={first.paymentMethod} status={first.paymentStatus} /></div>
        <ul className="divide-y divide-border rounded-lg border border-border text-left text-sm">
          {g.map((o) => <li key={o.id} className="flex justify-between gap-2 p-2"><span className="min-w-0 break-words">{o.quantity} x {o.product.name}</span><span className="shrink-0">{peso(o.product.price * o.quantity)}</span></li>)}
        </ul>
        {discount > 0 && <p className="flex justify-between text-sm text-success"><span>Promo {first.voucherCode}</span><span>-{peso(discount)}</span></p>}
        <p className="flex justify-between font-semibold"><span>Total</span><span className="text-forest">{peso(total)}</span></p>
        <p className={cn("rounded-lg px-3 py-2 text-xs font-medium", first.paymentStatus === "Paid" ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
          {first.paymentStatus === "Paid" ? "Paid. Just show your code at pickup." : first.paymentMethod === "GCash" ? "GCash (mock): staff will confirm your payment when you claim your order." : "Cash on Pickup: please pay when you claim your order."}
        </p>
        <Link className="btn-gold w-full" to="/customer/orders">Track my orders</Link>
        <Link className="btn-ghost w-full" to="/shop">Continue shopping</Link>
      </div>
    </Page>
  );
}
