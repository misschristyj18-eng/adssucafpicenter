import { useState } from "react";
import { cancelOrder, errMsg, updateOrderStatus } from "@/lib/api";
import type { Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { fmtDateTime } from "@/lib/format";
import { lineTotal } from "@/lib/rules";
import { Modal, Badge, ProductImg, Msg, PayTag, peso } from "./ui";

export const FLOW: OrderStatus[] = ["PENDING", "PROCESSING", "READY", "COMPLETED"];

// Full breakdown of one checkout (all items that share a pickup code).
// mode "customer": can cancel while pending. mode "staff": can change each item's status.
export default function OrderDetailModal({ orders, mode = "customer", onClose, onChanged }: { orders: Order[]; mode?: "customer" | "staff"; onClose: () => void; onChanged?: () => void }) {
  const [msg, setMsg] = useState({ text: "", error: false });
  if (!orders?.length) return null;
  const first = orders[0]!;
  const total = orders.reduce((s, o) => s + lineTotal(o), 0);
  const discount = orders.reduce((s, o) => s + o.discountAmount, 0);
  const stage = Math.min(...orders.map((o) => FLOW.indexOf(o.status)));
  const batches = [...new Set(orders.map((o) => o.batch?.batchCode).filter(Boolean))];

  const setStatus = async (o: Order, status: OrderStatus) => {
    try { await updateOrderStatus(o.id, status); setMsg({ text: "Status updated", error: false }); onChanged?.(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const cancel = async () => {
    if (!confirm("Cancel this order?")) return;
    try { for (const o of orders) await cancelOrder(o.id); onChanged?.(); onClose(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };

  return (
    <Modal title={`Order ${first.code}`} onClose={onClose}>
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium">Progress</span><Badge value={FLOW[stage] ?? "PENDING"} /></div>
          <div className="grid grid-cols-4 gap-1.5">{FLOW.map((s, i) => <div key={s}><div className={cn("h-2 rounded-full", i <= stage ? "bg-forest" : "bg-border")} /><p className="mt-1 text-center text-[10px] text-muted-foreground">{s[0] + s.slice(1).toLowerCase()}</p></div>)}</div>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">Placed</dt><dd>{fmtDateTime(first.createdAt)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Type</dt><dd>{[...new Set(orders.map((o) => o.type.replace("_", "-")))].join(", ")}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-muted-foreground">Payment</dt><dd><PayTag method={first.paymentMethod} status={first.paymentStatus} /></dd></div>
          {mode === "staff" && first.customer && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Customer</dt><dd>{first.customer.name}{first.customer.email && <span className="text-muted-foreground"> · {first.customer.email}</span>}</dd></div>}
          {batches.length > 0 && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Batch</dt><dd>{batches.join(", ")}</dd></div>}
        </dl>
        <div className="divide-y divide-border rounded-xl border border-border">
          {orders.map((o) => (
            <div key={o.id} className="flex items-center gap-3 p-3">
              <ProductImg src={o.product.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-border p-1" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug">{o.product.name}</p>
                <p className="text-xs text-muted-foreground">{o.quantity} x {peso(o.product.price)}</p>
              </div>
              <div className="shrink-0 space-y-1 text-right">
                <p className="text-sm font-semibold">{peso(o.product.price * o.quantity)}</p>
                {mode === "staff"
                  ? <select className="input w-auto! py-1! text-xs" value={o.status} onChange={(e) => setStatus(o, e.target.value as OrderStatus)} aria-label="Order status">{FLOW.map((s) => <option key={s}>{s}</option>)}</select>
                  : <Badge value={o.status} />}
              </div>
            </div>
          ))}
        </div>
        {discount > 0 && <p className="flex justify-between text-sm text-success"><span>Promo {first.voucherCode}</span><span>-{peso(discount)}</span></p>}
        <p className="flex justify-between text-base font-semibold"><span>Total</span><span className="text-forest">{peso(total)}</span></p>
        <Msg {...msg} />
        {mode === "customer" && orders.every((o) => o.status === "PENDING") && <button className="btn-ghost w-full text-destructive!" onClick={cancel}>Cancel order</button>}
        {mode === "customer" && !orders.every((o) => o.status === "COMPLETED") && <p className="text-xs text-muted-foreground">Show your pickup code <b>{first.code}</b> at the Business Center to {first.paymentStatus === "Paid" || first.paymentMethod === "GCash" ? "claim" : "pay and claim"} your order.</p>}
      </div>
    </Modal>
  );
}
