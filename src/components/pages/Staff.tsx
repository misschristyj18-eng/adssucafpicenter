import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addStep, completeByCode, deleteProduct, deleteStep, errMsg, getAllInquiries, getAllOrders, saveProduct, updateInquiryStatus, updateOrderStatus } from "@/lib/api";
import { isLow } from "@/lib/analytics";
import { useProducts } from "@/lib/hooks";
import type { InquiryStatus, Order, OrderStatus, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";
import { lineTotal } from "@/lib/rules";
import { Page, Table, Badge, Empty, Msg, StatusTag, PayTag, Loading, peso } from "@/components/app/ui";
import Icon from "@/components/app/Icon";
import SalesDashboard from "@/components/app/SalesDashboard";
import OrderDetailModal, { FLOW } from "@/components/app/OrderDetailModal";
import InquiryDetailModal from "@/components/app/InquiryDetailModal";

const INQ_STATUS: InquiryStatus[] = ["PENDING", "REVIEWED", "REPLIED"];
const useOrders = () => useQuery({ queryKey: ["orders", "all"], queryFn: getAllOrders });
const useInquiries = () => useQuery({ queryKey: ["inquiries", "all"], queryFn: getAllInquiries });

export function ManageOrders() {
  const { data: orders = [], refetch, isLoading } = useOrders();
  const qc = useQueryClient();
  const search = useSearch({ strict: false }) as { status?: string; code?: string };
  const nav = useNavigate();
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const status = search.status || "ALL";
  const codeParam = search.code;
  useEffect(() => { if (codeParam) setOpen(codeParam); }, [codeParam]);
  const reload = () => { refetch(); qc.invalidateQueries({ queryKey: ["orders"] }); };
  const setStatus = async (id: number, s: OrderStatus) => { try { await updateOrderStatus(id, s); setErr(""); reload(); } catch (x) { setErr(errMsg(x)); } };
  const shown = orders.filter((o) => (status === "ALL" || o.status === status) && (!codeParam || o.code === codeParam));
  const group = open ? orders.filter((o) => o.code === open) : [];
  return (
    <Page icon="cart" title="Orders" subtitle="Tap an order for the full breakdown. Update the status so customers can track it.">
      <div className="flex flex-wrap gap-2">
        {["ALL", ...FLOW].map((s) => <button key={s} className={status === s && !codeParam ? "pill-active" : "pill"} onClick={() => nav({ to: "/staff/orders", search: s === "ALL" ? {} : { status: s } })}>{s === "ALL" ? "All" : s[0] + s.slice(1).toLowerCase()}</button>)}
        {codeParam && <button className="pill-active" onClick={() => nav({ to: "/staff/orders", search: {} })}>Code {codeParam} ✕</button>}
      </div>
      <Msg text={err} error />
      {isLoading ? <Loading text="Loading orders..." /> : !shown.length ? <Empty icon="clipboard" text="No orders match this filter." /> : (
        <Table head={["Code", "Customer", "Product", "Qty", "Type", "Payment", "Status"]}>
          {shown.map((o) => (
            <tr key={o.id} className="cursor-pointer transition hover:bg-muted" onClick={() => setOpen(o.code)}>
              <td className="td font-medium">{o.code}</td><td className="td">{o.customer?.name}</td><td className="td">{o.product.name}</td><td className="td">{o.quantity}</td><td className="td"><Badge value={o.type} /></td><td className="td"><PayTag method={o.paymentMethod} status={o.paymentStatus} /></td>
              <td className="td" onClick={(e) => e.stopPropagation()}><select className="input w-auto! py-1!" value={o.status} onChange={(e) => setStatus(o.id, e.target.value as OrderStatus)} aria-label={`Status of ${o.code}`}>{FLOW.map((s) => <option key={s}>{s}</option>)}</select></td>
            </tr>
          ))}
        </Table>
      )}
      {group.length > 0 && <OrderDetailModal orders={group} mode="staff" onClose={() => { setOpen(null); if (codeParam) nav({ to: "/staff/orders", search: {} }); }} onChanged={reload} />}
    </Page>
  );
}

export function InquiryDesk() {
  const { data: list = [], refetch, isLoading } = useInquiries();
  const [openId, setOpenId] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const setStatus = async (id: number, status: InquiryStatus) => { try { await updateInquiryStatus(id, status); refetch(); } catch (x) { setErr(errMsg(x)); } };
  const current = list.find((i) => i.id === openId);
  return (
    <Page icon="mail" title="Inquiry Desk" subtitle="Tap an inquiry to read it in full. Inquiries and bulk quote requests from MSMEs. Set the status once you reply.">
      <Msg text={err} error />
      {isLoading ? <Loading text="Loading inquiries..." /> : !list.length ? <Empty icon="mail" text="No inquiries yet. MSME partner messages will appear here." /> : (
        <Table head={["Business", "Contact", "Request", "Date", "Status"]}>
          {list.map((i) => (
            <tr key={i.id} className="cursor-pointer transition hover:bg-muted" onClick={() => setOpenId(i.id)}>
              <td className="td font-medium">{i.msmeName}</td><td className="td">{i.email}</td>
              <td className="td max-w-xs text-xs">{i.type === "BULK_ORDER" ? <><span className="mr-1 rounded bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium text-warning">BULK</span>{i.quantity} packs of {i.productName}{i.neededBy ? `, needed by ${fmtDate(i.neededBy)}` : ""}</> : <span className="line-clamp-2">{i.message}</span>}</td>
              <td className="td whitespace-nowrap">{fmtDate(i.createdAt)}</td>
              <td className="td" onClick={(e) => e.stopPropagation()}><select className="input w-auto! py-1!" value={i.status} onChange={(e) => setStatus(i.id, e.target.value as InquiryStatus)} aria-label={`Status of inquiry from ${i.msmeName}`}>{INQ_STATUS.map((s) => <option key={s}>{s}</option>)}</select></td>
            </tr>
          ))}
        </Table>
      )}
      {current && <InquiryDetailModal inquiry={current} canEdit onClose={() => setOpenId(null)} onChanged={() => refetch()} />}
    </Page>
  );
}

export function StaffDashboard() {
  const { data: inq = [], isLoading } = useInquiries();
  return (
    <Page icon="dashboard" title="Business Center Dashboard" subtitle="Live sales, inventory, and order activity. Tap a card to open details.">
      <nav aria-label="Quick actions" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link className="btn-gold justify-start px-4 py-3" to="/staff/pickup"><Icon name="check" size={18} />Verify Pickup</Link>
        <Link className="btn-green justify-start px-4 py-3" to="/staff/products"><Icon name="box" size={18} />Manage Products</Link>
        <Link className="btn-ghost justify-start px-4 py-3" to="/staff/inquiries"><Icon name="mail" size={18} />View Inquiries</Link>
      </nav>
      <SalesDashboard />
      <div>
        <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold text-forest">Latest inquiries</h3><Link to="/staff/inquiries" className="text-xs text-forest underline">Open Inquiry Desk</Link></div>
        {isLoading ? <Loading text="Loading inquiries..." /> : !inq.length ? <Empty icon="mail" text="No inquiries yet." /> : (
          <Table head={["Business", "Request", "Status"]}>
            {inq.slice(0, 4).map((i) => <tr key={i.id}><td className="td font-medium">{i.msmeName}</td><td className="td max-w-xs truncate text-xs">{i.type === "BULK_ORDER" ? `Bulk: ${i.quantity} x ${i.productName}` : i.message}</td><td className="td"><Badge value={i.status} /></td></tr>)}
          </Table>
        )}
      </div>
    </Page>
  );
}

// Verify Pickup: choose an order from the list (or dropdown), review it, then press Release Order.
export function VerifyPickup() {
  const { data: all = [], refetch, isLoading } = useOrders();
  const qc = useQueryClient();
  const orders = all.filter((o) => ["PENDING", "READY"].includes(o.status));
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState("");
  const [msg, setMsg] = useState({ text: "", error: false });
  // One entry per pickup code (a checkout can contain several products)
  type Group = { code: string; customer: string; items: Order[]; total: number; status: OrderStatus; paid: boolean; method: string };
  const groups = Object.values(orders.reduce<Record<string, Group>>((m, o) => {
    const g = (m[o.code] ||= { code: o.code, customer: o.customer?.name || o.customerName, items: [], total: 0, status: o.status, paid: o.paymentStatus === "Paid", method: o.paymentMethod });
    g.items.push(o); g.total += lineTotal(o); if (o.status === "PENDING") g.status = "PENDING";
    return m;
  }, {}));
  const term = q.trim().toLowerCase();
  const shown = groups.filter((g) => !term || g.code.toLowerCase().includes(term) || g.customer.toLowerCase().includes(term) || g.items.some((o) => o.product.name.toLowerCase().includes(term)));
  const current = groups.find((g) => g.code === selected);
  const release = async () => {
    if (!current || !confirm(`Release order ${current.code} to ${current.customer}?${current.paid ? "" : " Make sure cash payment was received."}`)) return;
    try { await completeByCode(current.code); setMsg({ text: `Order ${current.code} released and marked completed.`, error: false }); setSelected(""); refetch(); qc.invalidateQueries({ queryKey: ["orders"] }); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  return (
    <Page back icon="check" title="Verify Pickup" subtitle="Pick a pending or ready order, check the items, then release it.">
      <div className="card space-y-3">
        <label className="block text-sm text-muted-foreground">Choose an order
          <select className="input mt-1" value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="">Select a pending or ready order...</option>
            {groups.map((g) => <option key={g.code} value={g.code}>{g.code} · {g.customer} · {g.items.length} item(s) · {peso(g.total)}</option>)}
          </select>
        </label>
        <input className="input" placeholder="Filter the list below (optional): code, customer, or product" aria-label="Filter orders" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Msg {...msg} />
      <div className="grid w-full min-w-0 grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="flex min-w-0 flex-col gap-2 overflow-hidden lg:col-span-3">
          <h3 className="text-sm font-semibold text-forest">Waiting for pickup ({shown.length})</h3>
          {isLoading ? <Loading text="Loading orders..." /> : !shown.length ? <Empty icon="check" text={groups.length ? "No orders match your filter." : "No pending or ready orders right now."} /> : (
            <div className="flex max-h-[28rem] min-w-0 flex-col gap-2 overflow-y-auto overflow-x-hidden pr-1">
              {shown.map((g) => (
                <button key={g.code} type="button" onClick={() => setSelected(g.code)} className={cn("flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border-2 bg-card p-3 text-left transition", g.code === selected ? "border-forest bg-success-soft" : "border-border hover:border-input")}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium tracking-wider text-forest">{g.code}</span>
                    <span className="line-clamp-2 block break-words text-sm text-muted-foreground">{g.customer} · {g.items.map((o) => `${o.quantity} x ${o.product.name}`).join(", ")}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1 text-right"><span className="block text-sm font-semibold">{peso(g.total)}</span><Badge value={g.status} /><PayTag method={g.method} status={g.paid ? "Paid" : "Pending"} /></span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="min-w-0 lg:col-span-2">
          <div className="card flex min-w-0 flex-col gap-3 overflow-hidden lg:sticky lg:top-20">
            <h3 className="text-sm font-semibold text-forest">Order details</h3>
            {!current ? <p className="text-sm text-muted-foreground">Select an order from the list to see its items.</p> : (
              <>
                <p className="text-sm"><b>{current.code}</b><br /><span className="text-muted-foreground">{current.customer}</span></p>
                <div className="divide-y divide-border rounded-lg border border-border">
                  {current.items.map((o) => <div key={o.id} className="flex justify-between gap-2 p-2 text-sm"><span className="min-w-0 break-words">{o.quantity} x {o.product.name}{o.type === "PRE_ORDER" && <span className="ml-1 text-xs text-special">(pre-order)</span>}</span><span className="shrink-0">{peso(o.product.price * o.quantity)}</span></div>)}
                </div>
                <PayTag method={current.method} status={current.paid ? "Paid" : "Pending"} />
                <p className="flex justify-between gap-2 text-base font-semibold"><span>{current.paid ? "Already paid" : "Total to collect"}</span><span className="shrink-0">{peso(current.total)}</span></p>
                <button className="btn-gold w-full shrink-0 py-2.5" onClick={release}>Release Order</button>
              </>
            )}
          </div>
        </div>
      </div>
    </Page>
  );
}

const blank = { name: "", price: "", category: "", shelfLifeDays: "90", imageUrl: "", description: "", status: "MARKET_READY", stock: "0", sourceMaterial: "", sourceLocation: "", farmerSource: "", preorderGoal: "100", featured: false, gallery: "" };
type Form = typeof blank;

export function ManageProducts() {
  const { data: products = [], refetch, isLoading } = useProducts();
  const search = useSearch({ strict: false }) as { filter?: string };
  const nav = useNavigate();
  const lowOnly = search.filter === "low";
  const [f, setF] = useState<Form>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [journeyId, setJourneyId] = useState<number | null>(null);
  const [step, setStep] = useState({ title: "", description: "" });
  const [msg, setMsg] = useState({ text: "", error: false });
  const journeyOf = products.find((p) => p.id === journeyId) || null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await saveProduct(editing, { ...f, gallery: f.gallery.split(",").map((s) => s.trim()).filter(Boolean) });
      setF(blank); setEditing(null); setMsg({ text: "Saved", error: false }); refetch();
    } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const edit = (p: Product) => {
    setEditing(p.id);
    setF({ name: p.name, price: String(p.price), category: p.category, shelfLifeDays: String(p.shelfLifeDays), imageUrl: p.imageUrl || "", description: p.description, status: p.status, stock: String(p.stock), sourceMaterial: p.sourceMaterial || "", sourceLocation: p.sourceLocation || "", farmerSource: p.farmerSource || "", preorderGoal: String(p.preorderGoal), featured: p.featured, gallery: (p.gallery || []).join(", ") });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const del = async (id: number) => { if (confirm("Delete this product? This cannot be undone.")) { try { await deleteProduct(id); refetch(); } catch (x) { setMsg({ text: errMsg(x), error: true }); } } };
  const onAddStep = async (e: FormEvent) => {
    e.preventDefault();
    if (!journeyOf) return;
    try { await addStep(journeyOf.id, Math.max(0, ...journeyOf.steps.map((s) => s.stepNumber)) + 1, step.title, step.description); setStep({ title: "", description: "" }); refetch(); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const onDelStep = async (id: number) => { try { await deleteStep(id); refetch(); } catch (x) { setMsg({ text: errMsg(x), error: true }); } };
  const shown = lowOnly ? products.filter(isLow) : products;
  const set = (k: keyof Form) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <Page icon="box" title="Manage Products & Journey" subtitle="Add or edit products and their Resource-to-Product journey steps.">
      <form onSubmit={save} className="card grid gap-4 md:grid-cols-3">
        <input className="input" placeholder="Product name" aria-label="Product name" required maxLength={100} value={f.name} onChange={set("name")} />
        <input className="input" type="number" step="0.01" min="0" max="100000" placeholder="Price" aria-label="Price" required value={f.price} onChange={set("price")} />
        <input className="input" placeholder="Category" aria-label="Category" required maxLength={50} value={f.category} onChange={set("category")} />
        <input className="input" type="number" min="1" max="3650" placeholder="Shelf life (days)" aria-label="Shelf life (days)" value={f.shelfLifeDays} onChange={set("shelfLifeDays")} />
        <select className="input" value={f.status} onChange={set("status")} aria-label="Status"><option value="MARKET_READY">Market-Ready</option><option value="PILOT">Pilot Batch</option><option value="RESEARCH">Under Research</option></select>
        <input className="input" type="number" min="0" placeholder="Stock (packs)" aria-label="Stock (packs)" value={f.stock} onChange={set("stock")} />
        <input className="input" placeholder="Local source material (e.g. Catfish)" aria-label="Local source material" maxLength={100} value={f.sourceMaterial} onChange={set("sourceMaterial")} />
        <input className="input md:col-span-2" placeholder="Source location / farmer group" aria-label="Source location" maxLength={150} value={f.sourceLocation} onChange={set("sourceLocation")} />
        <input className="input md:col-span-2" placeholder="Farmer group (e.g. Bunawan Farmers Assoc.)" aria-label="Farmer group" maxLength={150} value={f.farmerSource} onChange={set("farmerSource")} />
        <input className="input" type="number" min="1" max="100000" placeholder="Pre-order goal (packs)" aria-label="Pre-order goal (packs)" value={f.preorderGoal} onChange={set("preorderGoal")} />
        <input className="input md:col-span-2" placeholder="Image URL (https://...)" aria-label="Image URL" maxLength={300} value={f.imageUrl} onChange={set("imageUrl")} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-forest" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} />Feature on homepage</label>
        <input className="input md:col-span-3" placeholder="Extra photo URLs, separated by commas (optional)" aria-label="Extra photo URLs" value={f.gallery} onChange={set("gallery")} />
        <textarea className="input md:col-span-3" rows={2} placeholder="Description" aria-label="Description" maxLength={1000} value={f.description} onChange={set("description")} />
        <div className="flex items-center gap-2 md:col-span-3">
          <button className="btn-gold">{editing ? "Update Product" : "Add Product"}</button>
          {editing && <button type="button" className="btn-ghost" onClick={() => { setEditing(null); setF(blank); }}>Cancel</button>}
          <Msg {...msg} />
        </div>
      </form>
      <div className="flex flex-wrap gap-2">
        <button className={!lowOnly ? "pill-active" : "pill"} onClick={() => nav({ to: "/staff/products", search: {} })}>All products</button>
        <button className={lowOnly ? "pill-active" : "pill"} onClick={() => nav({ to: "/staff/products", search: { filter: "low" } })}>Low stock</button>
      </div>
      {isLoading ? <Loading text="Loading products..." /> : !shown.length ? <Empty icon="box" text="No products match this filter." /> : (
        <Table head={["Product", "Category", "Price", "Stock", "Status", "Steps", ""]}>
          {shown.map((p) => (
            <tr key={p.id} className={isLow(p) ? "bg-warning-soft/60" : ""}>
              <td className="td font-medium">{p.name}{p.featured && <span className="ml-1 text-[10px] text-gold-dark">featured</span>}</td><td className="td">{p.category}</td><td className="td">{peso(p.price)}</td>
              <td className="td">{p.stock}</td><td className="td"><StatusTag status={p.status} /></td><td className="td">{p.steps.length}</td>
              <td className="td space-x-1 whitespace-nowrap">
                <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setJourneyId(p.id)}>Journey</button>
                <button className="btn-ghost px-2 py-1 text-xs" onClick={() => edit(p)}>Edit</button>
                <button className="btn-ghost px-2 py-1 text-xs text-destructive!" onClick={() => del(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </Table>
      )}
      {journeyOf && (
        <div className="card space-y-3">
          <h3 className="text-sm font-semibold text-forest">Journey steps – {journeyOf.name}</h3>
          {journeyOf.steps.map((s) => (
            <div key={s.id} className="flex items-start justify-between gap-2 rounded-lg bg-muted p-2 text-sm"><p><b>{s.stepNumber}. {s.title}</b> – {s.description}</p><button className="text-destructive" onClick={() => onDelStep(s.id)}>Delete</button></div>
          ))}
          <form onSubmit={onAddStep} className="grid gap-2 md:grid-cols-3">
            <input className="input" placeholder="Step title" aria-label="Step title" required maxLength={100} value={step.title} onChange={(e) => setStep({ ...step, title: e.target.value })} />
            <input className="input" placeholder="Description" aria-label="Step description" maxLength={500} value={step.description} onChange={(e) => setStep({ ...step, description: e.target.value })} />
            <button className="btn-green">Add Step</button>
          </form>
        </div>
      )}
    </Page>
  );
}
