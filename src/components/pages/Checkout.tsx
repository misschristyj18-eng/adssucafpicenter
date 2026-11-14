import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { createOrder, errMsg } from "@/lib/api";
import { useCart } from "@/lib/cart";
import type { OrderType } from "@/lib/types";
import Icon from "@/components/app/Icon";
import { Page, peso, Msg } from "@/components/app/ui";

export default function Checkout() {
  const { items, total, clear } = useCart();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [type, setType] = useState<OrderType>("REGULAR");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const place = async () => {
    setBusy(true); setErr("");
    try {
      const code = await createOrder(items.map((i) => ({ productId: i.product.id, quantity: i.qty })), type);
      clear(); setDone(code);
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (e) { setErr(errMsg(e)); }
    setBusy(false);
  };

  if (done) return (
    <Page back title="Order Placed" icon="check" subtitle="Show this pickup code at the Business Center to pay and claim your order.">
      <div className="card mx-auto max-w-sm space-y-3 text-center">
        <Icon name="check" circle size={48} className="mx-auto" />
        <p className="text-xs text-muted-foreground">Your pickup code</p>
        <p className="text-3xl font-semibold tracking-widest text-forest">{done}</p>
        <button className="btn-gold w-full" onClick={() => nav({ to: "/customer/orders" })}>Track my orders</button>
      </div>
    </Page>
  );

  return (
    <Page back title="Checkout" icon="cart" subtitle="Pay and claim your order at the Business Center (pickup).">
      <div className="card space-y-3">
        {!items.length && <p className="text-muted-foreground">Your cart is empty. <Link className="text-forest underline" to="/shop">Go shopping</Link></p>}
        {items.map(({ product, qty }) => (
          <div key={product.id} className="flex justify-between text-sm"><span>{product.name} x {qty}</span><span>{peso(product.price * qty)}</span></div>
        ))}
        <div className="flex justify-between border-t border-border pt-2 font-semibold"><span>Total</span><span>{peso(total)}</span></div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-1"><input type="radio" className="accent-forest" checked={type === "REGULAR"} onChange={() => setType("REGULAR")} /> Regular order</label>
          <label className="flex items-center gap-1"><input type="radio" className="accent-forest" checked={type === "PRE_ORDER"} onChange={() => setType("PRE_ORDER")} /> Pre-order (next batch)</label>
        </div>
        <Msg text={err} error />
        <button className="btn-gold w-full sm:w-auto" disabled={!items.length || busy} onClick={place}>{busy ? "Placing..." : "Place Order"}</button>
      </div>
    </Page>
  );
}
