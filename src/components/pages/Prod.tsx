import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { adjustStock, allocateOrder, createBatch, errMsg, getAlertConfig, getBatches, getExpiring, getPreOrders, logSpoiled, setAlertConfig } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { productionCsv } from "@/lib/reports";
import { canLogSpoiled, demandForecast, spoiledThisMonth } from "@/lib/rules";
import { isLow } from "@/lib/analytics";
import { useProducts } from "@/lib/hooks";
import type { Batch, Product } from "@/lib/types";
import Icon from "@/components/app/Icon";
import { Page, Table, Badge, Empty, Stat, StatusTag, Msg, Loading } from "@/components/app/ui";
import { cn } from "@/lib/utils";

const useBatches = () => useQuery({ queryKey: ["batches"], queryFn: getBatches });
const usePreOrders = () => useQuery({ queryKey: ["orders", "pre"], queryFn: getPreOrders });
const useExpiring = () => useQuery({ queryKey: ["expiring"], queryFn: getExpiring });
const useAlertConfig = () => useQuery({ queryKey: ["alert-config"], queryFn: getAlertConfig });

// Pre-Order Planner: how many packs to make, and which batch each pre-order is filled from
export function PreOrderPlanner() {
  const { data: orders = [], refetch, isLoading } = usePreOrders();
  const { data: batches = [] } = useBatches();
  const [err, setErr] = useState("");
  const totals = useMemo(() => {
    const t: Record<string, number> = {};
    orders.filter((o) => o.status !== "COMPLETED").forEach((o) => { t[o.product.name] = (t[o.product.name] || 0) + o.quantity; });
    return Object.entries(t);
  }, [orders]);
  const allocate = async (id: number, batchId: string) => { try { await allocateOrder(id, batchId ? Number(batchId) : null); setErr(""); refetch(); } catch (x) { setErr(errMsg(x)); } };
  return (
    <Page icon="clipboard" title="Pre-Order Production Planner" subtitle="See how many packs to produce, then allocate pre-orders to batches.">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        {isLoading && <div className="col-span-full"><Loading text="Loading pre-orders..." /></div>}
        {!isLoading && !totals.length && <div className="col-span-full"><Empty icon="clipboard" text="No open pre-orders." /></div>}
        {totals.map(([name, qty]) => <Stat key={name} icon="box" label={`${name} – to produce`} value={`${qty} pcs`} to="/prod/qr" />)}
      </div>
      <Msg text={err} error />
      {orders.length > 0 && (
        <Table head={["Code", "Customer", "Product", "Qty", "Status", "Allocated batch"]}>
          {orders.map((o) => (
            <tr key={o.id}>
              <td className="td font-medium">{o.code}</td><td className="td">{o.customerName}</td><td className="td">{o.product.name}</td><td className="td">{o.quantity}</td><td className="td"><Badge value={o.status} /></td>
              <td className="td">
                <select className="input w-auto! py-1!" value={o.batchId || ""} onChange={(e) => allocate(o.id, e.target.value)} aria-label={`Batch for ${o.code}`}>
                  <option value="">— not allocated —</option>
                  {batches.filter((b) => b.productId === o.productId && !b.isSpoiled).map((b) => <option key={b.id} value={b.id}>{b.batchCode}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Page>
  );
}

// Stock / Inventory management (Production Staff)
export function Inventory() {
  const { data: products = [], refetch, isLoading } = useProducts();
  const search = useSearch({ strict: false }) as { filter?: string };
  const nav = useNavigate();
  const lowOnly = search.filter === "low";
  const [amount, setAmount] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState({ text: "", error: false });
  const adjust = async (p: Product, sign: 1 | -1) => {
    const n = parseInt(amount[p.id] ?? "", 10);
    if (!Number.isInteger(n) || n <= 0) return setMsg({ text: "Enter a whole number greater than 0.", error: true });
    try { await adjustStock(p.id, sign * n); setAmount({ ...amount, [p.id]: "" }); setMsg({ text: `${p.name}: stock ${sign > 0 ? "increased" : "reduced"} by ${n}.`, error: false }); refetch(); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const shown = lowOnly ? products.filter(isLow) : products;
  return (
    <Page icon="stock" title="Inventory / Stock" subtitle="Add or remove packs (for example after production, spoilage, or a recount). New batches also add to stock.">
      <div className="flex flex-wrap gap-2">
        <button className={!lowOnly ? "pill-active" : "pill"} onClick={() => nav({ to: "/prod/inventory", search: {} })}>All products</button>
        <button className={lowOnly ? "pill-active" : "pill"} onClick={() => nav({ to: "/prod/inventory", search: { filter: "low" } })}>Low stock</button>
      </div>
      <Msg {...msg} />
      {isLoading ? <Loading text="Loading stock..." /> : !shown.length ? <Empty icon="stock" text="No products match this filter." /> : (
        <Table head={["Product", "Status", "Stock", "Adjust packs"]}>
          {shown.map((p) => (
            <tr key={p.id} className={isLow(p) ? "bg-warning-soft/60" : ""}>
              <td className="td font-medium">{p.name}</td><td className="td"><StatusTag status={p.status} /></td>
              <td className="td text-base font-semibold">{p.stock}</td>
              <td className="td">
                <div className="flex items-center gap-1">
                  <input className="input w-20! py-1!" type="number" min="1" placeholder="Qty" aria-label={`Packs for ${p.name}`} value={amount[p.id] || ""} onChange={(e) => setAmount({ ...amount, [p.id]: e.target.value })} />
                  <button className="btn-green px-3 py-1.5 text-xs" onClick={() => adjust(p, 1)}>Add</button>
                  <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => adjust(p, -1)}>Remove</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Page>
  );
}

export function ProdStaffDashboard() {
  const { data: pre = [] } = usePreOrders();
  const { data: batches = [], isLoading } = useBatches();
  const { data: expiring = [] } = useExpiring();
  const { data: products = [] } = useProducts();
  const cfg = useAlertConfig();
  const [err, setErr] = useState("");
  const open = pre.filter((o) => o.status !== "COMPLETED").length;
  const low = products.filter(isLow);
  const forecast = demandForecast(pre);
  const spoiled = spoiledThisMonth(batches);
  const download = () => {
    try { productionCsv(batches, products, cfg.data?.daysBeforeExpiry ?? 3); setErr(""); } catch { setErr("Could not create the report. Please try again."); }
  };
  return (
    <Page icon="factory" title="CAFPI Production Dashboard" subtitle="Pre-orders, batches, and stock. Tap a card to open details."
      action={<button type="button" className="btn-gold px-3 py-1.5 text-xs" onClick={download} disabled={isLoading}><Icon name="download" size={14} />Download Report (CSV)</button>}>
      <Msg text={err} error />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-5">
        <Stat icon="clipboard" label="Open pre-orders" value={open} to="/prod/planner" />
        <Stat icon="qr" label="Batches" value={batches.length} to="/prod/qr" />
        <Stat icon="alert" label="Batches near expiry" value={expiring.length} to="/prod/alerts" />
        <Stat icon="stock" label="Low stock" value={low.length} to="/prod/inventory" search={{ filter: "low" }} />
        <Stat icon="box" label="Total Spoiled Packs this Month" value={spoiled} to="/prod/qr" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Link className="btn-green" to="/prod/planner">Pre-Order Planner</Link><Link className="btn-green" to="/prod/qr">Batches & QR</Link><Link className="btn-green" to="/prod/inventory">Inventory / Stock</Link><Link className="btn-green" to="/prod/alerts">Expiry Alert Settings</Link>
      </div>
      <section className="card space-y-3" aria-labelledby="forecast-title">
        <h3 id="forecast-title" className="flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="chart" circle size={26} />Demand Forecast</h3>
        {!forecast.length ? <p className="text-sm text-muted-foreground">No pending pre-orders right now, so there is no extra production needed this week.</p> : (
          <ul className="space-y-2">
            {forecast.map((f) => (
              <li key={f.name} className="rounded-lg border border-border bg-muted p-3 text-sm">
                Based on current pre-orders, you need to produce at least <b className="text-forest">{f.packs} pack{f.packs === 1 ? "" : "s"}</b> of <b>{f.name}</b> this week.
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">Counts open pre-orders that are not yet assigned to a batch.</p>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-danger"><Icon name="alert" size={16} />Expiring soon</h3>
          {!expiring.length && <p className="text-sm text-muted-foreground">No batches are near expiry.</p>}
          {expiring.map((b) => <p key={b.id} className="border-b border-border py-1.5 text-sm last:border-0">{b.product?.name} ({b.batchCode}) – expires {fmtDate(b.expDate)}</p>)}
          {expiring.length > 0 && <Link to="/prod/qr" className="mt-2 inline-block text-xs text-forest underline">Log spoiled batches</Link>}
        </div>
        <div className="card">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-warning"><Icon name="stock" size={16} />Low stock (below 10)</h3>
          {!low.length && <p className="text-sm text-muted-foreground">All market-ready products are well stocked.</p>}
          {low.map((p) => <p key={p.id} className="flex justify-between border-b border-border py-1.5 text-sm last:border-0"><span>{p.name}</span><b>{p.stock} left</b></p>)}
        </div>
      </div>
    </Page>
  );
}

// Expiry alert settings: warn X days before expiry, and choose which products or batches to watch.
// Customers, Production Staff and Staff alerts all follow these settings. Nothing selected = watch everything.
export function ExpiryAlertSettings() {
  const cfg = useAlertConfig();
  const { data: products = [] } = useProducts();
  const { data: batches = [] } = useBatches();
  const soon = useExpiring();
  const [days, setDays] = useState("3");
  const [pIds, setPIds] = useState<number[]>([]);
  const [bIds, setBIds] = useState<number[]>([]);
  const [msg, setMsg] = useState({ text: "", error: false });
  useEffect(() => {
    if (cfg.data) { setDays(String(cfg.data.daysBeforeExpiry)); setPIds(cfg.data.monitorProductIds); setBIds(cfg.data.monitorBatchIds); }
  }, [cfg.data]);
  const toggle = (list: number[], setList: (v: number[]) => void, id: number) => setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const watchAll = !pIds.length && !bIds.length;
  const left = (d: string) => { const n = Math.ceil((new Date(d).getTime() - Date.now()) / 864e5); return n < 0 ? "expired" : n === 0 ? "today" : `${n} day${n === 1 ? "" : "s"} left`; };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    try { await setAlertConfig(Number(days), pIds, bIds); setMsg({ text: "Expiry alert settings saved.", error: false }); soon.refetch(); cfg.refetch(); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  return (
    <Page icon="alert" title="Expiry Alert Settings" subtitle="Choose how early to warn and what to watch. Customers and staff see alerts based on these settings.">
      <form onSubmit={save} className="space-y-4">
        <div className="card max-w-sm space-y-2">
          <label className="block text-sm text-muted-foreground">Warn this many days before expiry
            <input className="input mt-1" type="number" min="1" max="365" required value={days} onChange={(e) => setDays(e.target.value)} />
          </label>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-2">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-forest">Products to monitor</h3>{pIds.length > 0 && <button type="button" className="text-xs text-forest underline" onClick={() => setPIds([])}>Clear</button>}</div>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {products.map((x) => <label key={x.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"><input type="checkbox" className="accent-forest" checked={pIds.includes(x.id)} onChange={() => toggle(pIds, setPIds, x.id)} />{x.name}</label>)}
            </div>
          </div>
          <div className="card space-y-2">
            <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-forest">Specific batches to monitor</h3>{bIds.length > 0 && <button type="button" className="text-xs text-forest underline" onClick={() => setBIds([])}>Clear</button>}</div>
            {!batches.length && <p className="text-sm text-muted-foreground">No batches yet. Create one under Batches & QR.</p>}
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {batches.filter((b) => !b.isSpoiled).map((b) => <label key={b.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted"><input type="checkbox" className="accent-forest" checked={bIds.includes(b.id)} onChange={() => toggle(bIds, setBIds, b.id)} /><span className="min-w-0 flex-1 truncate">{b.batchCode} · {b.product?.name}</span><span className="shrink-0 text-xs text-muted-foreground">{left(b.expDate)}</span></label>)}
            </div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{watchAll ? "Nothing is selected, so every batch is monitored." : `Monitoring ${pIds.length} product(s) and ${bIds.length} batch(es).`}</p>
        <Msg {...msg} />
        <button className="btn-gold px-6 py-2.5">Save settings</button>
      </form>
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-forest">Expiring now (with the saved settings)</h3>
        {!soon.data?.length ? <Empty text="No monitored batch is within the warning window." /> : (
          <Table head={["Batch", "Product", "Expires", "Time left"]}>
            {soon.data.map((b) => <tr key={b.id}><td className="td font-medium">{b.batchCode}</td><td className="td">{b.product?.name}</td><td className="td whitespace-nowrap">{fmtDate(b.expDate)}</td><td className="td text-warning">{left(b.expDate)}</td></tr>)}
          </Table>
        )}
      </div>
    </Page>
  );
}

// Create batches and print their QR labels
export function QRGenerator() {
  const { data: products = [], refetch: refetchProducts } = useProducts();
  const { data: batches = [], refetch, isLoading } = useBatches();
  const cfg = useAlertConfig();
  const qc = useQueryClient();
  const warnDays = cfg.data?.daysBeforeExpiry ?? 3;
  const [form, setForm] = useState({ productId: "", quantity: "30", mfgDate: new Date().toISOString().slice(0, 10) });
  const [sel, setSel] = useState<Batch | null>(null);
  const [origin, setOrigin] = useState("");
  const [msg, setMsg] = useState({ text: "", error: false });
  useEffect(() => setOrigin(window.location.origin), []);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const code = await createBatch(Number(form.productId), form.mfgDate, Number(form.quantity) || 0);
      const { data } = await refetch();
      refetchProducts();
      setSel(data?.find((b) => b.batchCode === code) || null);
      setMsg({ text: `Batch ${code} created`, error: false });
    } catch (err) { setMsg({ text: errMsg(err), error: true }); }
  };
  const url = (b: Batch) => `${origin}/trace/${b.batchCode}`;
  // Spoilage: remove a near-expiry or expired batch from stock
  const spoil = async (b: Batch) => {
    if (!confirm(`Log batch ${b.batchCode} (${b.product?.name}) as spoiled? Up to ${b.quantity} pack(s) will be removed from stock.`)) return;
    try {
      const n = await logSpoiled(b.id);
      setMsg({ text: `Batch ${b.batchCode} logged as spoiled. ${n} pack(s) removed from stock.`, error: false });
      refetch(); refetchProducts(); qc.invalidateQueries({ queryKey: ["expiring"] });
    } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const stateOf = (b: Batch) => {
    if (b.isSpoiled) return { label: "Spoiled", cls: "bg-danger-soft text-danger" };
    const t = new Date(b.expDate).getTime();
    if (t < Date.now()) return { label: "Expired", cls: "bg-danger-soft text-danger" };
    if (t <= Date.now() + warnDays * 864e5) return { label: "Near expiry", cls: "bg-warning-soft text-warning" };
    return { label: "Fresh", cls: "bg-success-soft text-success" };
  };
  return (
    <Page icon="qr" title="Batches & QR Labels" subtitle="Create a batch, then print its QR label for the package.">
      <div className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={create} className="card no-print space-y-3">
          <h3 className="text-sm font-semibold text-forest">New Batch</h3>
          <select className="input" required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} aria-label="Product">
            <option value="">Select product</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <label className="block text-xs text-muted-foreground">Manufacturing date
            <input type="date" className="input mt-1" value={form.mfgDate} onChange={(e) => setForm({ ...form, mfgDate: e.target.value })} />
          </label>
          <label className="block text-xs text-muted-foreground">Packs produced (added to stock)
            <input type="number" min="0" className="input mt-1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </label>
          <p className="text-xs text-muted-foreground">Expiry is computed from the product's shelf life.</p>
          <button className="btn-gold w-full">Create Batch</button>
          <Msg {...msg} />
        </form>
        <div className="card flex flex-col items-center justify-center gap-2 text-center lg:col-span-2">
          {sel ? (
            <>
              <QRCodeSVG value={url(sel)} size={160} />
              <p className="font-semibold text-forest">{sel.product?.name}</p>
              <p className="text-xs">Batch {sel.batchCode} · Exp {fmtDate(sel.expDate)}</p>
              <p className="break-all text-xs text-muted-foreground">{url(sel)}</p>
              <button className="btn-green no-print" onClick={() => window.print()}>Print QR Label</button>
            </>
          ) : <p className="text-muted-foreground">Select "Show QR" on a batch below, or create a new one.</p>}
        </div>
      </div>
      <div className="no-print space-y-2">
        <Msg {...msg} />
        {isLoading ? <Loading text="Loading batches..." /> : !batches.length ? <Empty icon="qr" text="No batches yet. Create one above." /> : (
          <Table head={["Batch", "Product", "Packs", "Mfg", "Expiry", "Status", ""]}>
            {batches.map((b) => {
              const st = stateOf(b);
              return (
                <tr key={b.id} className={cn(b.isSpoiled && "opacity-70")}>
                  <td className="td font-medium">{b.batchCode}</td><td className="td">{b.product?.name}</td><td className="td">{b.quantity}</td>
                  <td className="td whitespace-nowrap">{fmtDate(b.mfgDate)}</td><td className="td whitespace-nowrap">{fmtDate(b.expDate)}</td>
                  <td className="td"><span className={cn("whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", st.cls)}>{st.label}{b.isSpoiled ? ` · ${b.spoiledQty} removed` : ""}</span></td>
                  <td className="td">
                    <div className="flex items-center gap-1 whitespace-nowrap">
                      <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setSel(b)}>Show QR</button>
                      {canLogSpoiled(b, warnDays) && <button className="btn-ghost px-2 py-1 text-xs text-destructive!" onClick={() => spoil(b)}>Log as Spoiled</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </div>
    </Page>
  );
}
