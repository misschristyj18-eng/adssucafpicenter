import { useRef, useState, type FormEvent } from "react";
import { useSearch } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { createOrder, errMsg } from "@/lib/api";
import { useProducts } from "@/lib/hooks";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Page, Msg, ProductImg, StatusTag, peso } from "@/components/app/ui";

// Pre-order: pick a product from a visual grid, then set the quantity
export default function PreOrder() {
  const search = useSearch({ strict: false }) as { product?: number };
  const { data: products = [] } = useProducts();
  const qc = useQueryClient();
  const [sel, setSel] = useState(search.product ? String(search.product) : "");
  const [qty, setQty] = useState("1");
  const [msg, setMsg] = useState({ text: "", error: false });
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLFormElement>(null);

  const chosen = products.find((p) => String(p.id) === sel);
  // Recommended: products that need a pre-order (pilot or sold out) first, then the most popular ones
  const needs = (p: Product) => p.status !== "MARKET_READY" || p.stock === 0;
  const recommended = [...products].sort((a, b) => Number(needs(b)) - Number(needs(a)) || b.popularity - a.popularity).slice(0, 3);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sel) return setMsg({ text: "Please choose a product first.", error: true });
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1 || n > 1000) return setMsg({ text: "Quantity must be a whole number from 1 to 1000", error: true });
    setBusy(true);
    try {
      const code = await createOrder([{ productId: Number(sel), quantity: n }], "PRE_ORDER");
      setMsg({ text: `Pre-order placed! Pickup code: ${code}. CAFPI will include it in the next production batch.`, error: false });
      qc.invalidateQueries({ queryKey: ["orders"] });
    } catch (x) { setMsg({ text: errMsg(x), error: true }); }
    setBusy(false);
  };
  const pick = (id: number) => { setSel(String(id)); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  return (
    <Page icon="clock" title="Pre-Order" subtitle="Choose a product to reserve for the next production batch.">
      <form onSubmit={submit} ref={top} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Choose a product">
          {products.map((p) => {
            const on = String(p.id) === sel;
            return (
              <label key={p.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-card p-3 transition", on ? "border-forest bg-success-soft shadow-sm" : "border-border hover:border-input")}>
                <input type="radio" name="product" value={p.id} checked={on} onChange={() => setSel(String(p.id))} className="h-4 w-4 shrink-0 accent-forest" />
                <ProductImg src={p.imageUrl} alt={p.name} className="h-16 w-16 shrink-0 rounded border border-border p-1" />
                <span className="min-w-0 space-y-1">
                  <span className="block text-sm font-medium leading-snug">{p.name}</span>
                  <span className="block text-sm font-semibold text-forest">{peso(p.price)}</span>
                  <StatusTag status={p.status} />
                </span>
              </label>
            );
          })}
        </div>
        <div className="card flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="block flex-1 text-sm text-muted-foreground">Quantity (packs)
            <input className="input mt-1" type="number" min="1" max="1000" value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <p className="flex-1 text-sm text-muted-foreground">{chosen ? <>Selected: <b className="text-foreground">{chosen.name}</b><br />Estimated total: <b className="text-forest">{peso(chosen.price * (Number(qty) || 1))}</b></> : "No product selected yet."}</p>
          <button className="btn-gold px-6 py-2.5" disabled={busy || !sel}>{busy ? "Placing..." : "Submit Pre-Order"}</button>
        </div>
        <Msg {...msg} />
      </form>
      {recommended.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-forest">Recommended for Pre-Order</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {recommended.map((p) => (
              <div key={p.id} className="card flex flex-col gap-2 p-3!">
                <ProductImg src={p.imageUrl} alt={p.name} className="h-48 w-full rounded border border-border" />
                <p className="text-sm font-medium leading-snug">{p.name}</p>
                <p className="text-base font-semibold text-forest">{peso(p.price)}</p>
                <button type="button" className="btn-green mt-auto w-full" onClick={() => pick(p.id)}>Pre-order</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </Page>
  );
}
