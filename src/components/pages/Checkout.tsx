import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { createOrder, errMsg } from "@/lib/api";
import { useCart } from "@/lib/cart";
import type { OrderType, PaymentMethod } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "@/components/app/Icon";
import { Page, peso, Msg } from "@/components/app/ui";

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
  const [done, setDone] = useState<{ code: string; method: PaymentMethod } | null>(null);

  const place = async () => {
    setBusy(true); setErr("");
    try {
      if (method === "GCash") {
        // Mock gateway: 2-second "Processing..." screen, then "Payment Successful"
        setStage("processing");
        await wait(2000);
      }
      const code = await createOrder(items.map((i) => ({ productId: i.product.id, quantity: i.qty })), type, method);
      if (method === "GCash") { setStage("paid"); await wait(1200); }
      clear(); setDone({ code, method }); setStage("form");
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (e) { setErr(errMsg(e)); setStage("form"); }
    setBusy(false);
  };

  if (stage !== "form") return (
    <Page title="GCash Payment" icon="phone" subtitle="Prototype payment screen. No real money is charged.">
      <div className="card mx-auto flex max-w-sm flex-col items-center gap-4 py-10 text-center" role="status" aria-live="polite">
        {stage === "processing" ? (
          <>
            <span className="h-12 w-12 animate-spin rounded-full border-4 border-info/20 border-t-info" aria-hidden="true" />
            <p className="text-lg font-semibold text-info">Processing...</p>
            <p className="text-sm text-muted-foreground">Confirming {peso(total)} with GCash</p>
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

  if (done) return (
    <Page back title="Order Placed" icon="check" subtitle="Show this pickup code at the Business Center to claim your order.">
      <div className="card mx-auto max-w-sm space-y-3 text-center">
        <Icon name="check" circle size={48} className="mx-auto" />
        <p className="text-xs text-muted-foreground">Your pickup code</p>
        <p className="text-3xl font-semibold tracking-widest text-forest">{done.code}</p>
        <p className={cn("rounded-lg px-3 py-2 text-xs font-medium", done.method === "GCash" ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
          {done.method === "GCash" ? "Paid with GCash (mock). Just show your code at pickup." : "Cash on Pickup: please pay when you claim your order."}
        </p>
        <button className="btn-gold w-full" onClick={() => nav({ to: "/customer/orders" })}>Track my orders</button>
      </div>
    </Page>
  );

  return (
    <Page back title="Checkout" icon="cart" subtitle="Review your items, choose how to pay, then claim your order at the Business Center.">
      <div className="card space-y-3">
        <h2 className="text-sm font-semibold text-forest">1. Your items</h2>
        {!items.length && <p className="text-muted-foreground">Your cart is empty. <Link className="text-forest underline" to="/shop">Go shopping</Link></p>}
        {items.map(({ product, qty }) => (
          <div key={product.id} className="flex justify-between gap-2 text-sm"><span className="min-w-0">{product.name} x {qty}</span><span className="shrink-0">{peso(product.price * qty)}</span></div>
        ))}
        <div className="flex justify-between border-t border-border pt-2 font-semibold"><span>Total</span><span>{peso(total)}</span></div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-1"><input type="radio" name="otype" className="accent-forest" checked={type === "REGULAR"} onChange={() => setType("REGULAR")} /> Regular order</label>
          <label className="flex items-center gap-1"><input type="radio" name="otype" className="accent-forest" checked={type === "PRE_ORDER"} onChange={() => setType("PRE_ORDER")} /> Pre-order (next batch)</label>
        </div>
      </div>
      <fieldset className="card space-y-3">
        <legend className="sr-only">Payment method</legend>
        <h2 className="text-sm font-semibold text-forest">2. Payment method</h2>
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
        <button className="btn-gold w-full sm:w-auto" disabled={!items.length || busy} onClick={place}>{busy ? "Placing..." : method === "GCash" ? `Pay ${peso(total)} with GCash` : "Place Order"}</button>
      </fieldset>
    </Page>
  );
}
