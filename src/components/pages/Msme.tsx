import { useState, type FormEvent } from "react";
import { fmtDate } from "@/lib/format";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createBulkRequest, createInquiry, errMsg, getMyInquiries } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useProducts } from "@/lib/hooks";
import { catalogPdf } from "@/lib/reports";
import type { Inquiry } from "@/lib/types";
import Icon from "@/components/app/Icon";
import { MSME_SUPPORT_TEXT } from "@/lib/cafpi";
import InquiryDetailModal from "@/components/app/InquiryDetailModal";
import { Page, Table, Badge, Empty, Msg, Stat, Loading, peso } from "@/components/app/ui";

// About CAFPI's MSME support, shown on every MSME Inquiry Desk screen (public and logged in)
export function MsmeSupportNote({ className = "" }: { className?: string }) {
  return (
    <div className={`card flex items-start gap-3 border-l-4 border-l-gold ${className}`}>
      <Icon name="factory" circle size={36} />
      <div className="min-w-0"><p className="text-sm font-semibold text-forest">About CAFPI and MSMEs</p><p className="text-sm text-muted-foreground">{MSME_SUPPORT_TEXT}</p></div>
    </div>
  );
}

// Download the product catalog (PDF)
export function CatalogButton({ className = "btn-ghost px-3 py-1.5 text-xs" }: { className?: string }) {
  const { data: products } = useProducts();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const download = async () => {
    setBusy(true); setErr("");
    try { await catalogPdf(products || []); } catch { setErr("Could not create the catalog. Try again."); }
    setBusy(false);
  };
  return <span className="inline-flex flex-col"><button type="button" className={className} disabled={busy || !products} onClick={download}><Icon name="download" size={14} />{busy ? "Preparing..." : "Download Catalog"}</button>{err && <span className="text-xs text-destructive">{err}</span>}</span>;
}

export function InquiryForm() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [f, setF] = useState({ msmeName: user?.name || "", message: "" });
  const [msg, setMsg] = useState({ text: "", error: false });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try { await createInquiry(f.msmeName, f.message); setF({ ...f, message: "" }); setMsg({ text: "Inquiry sent! Track its status under My Inquiries.", error: false }); qc.invalidateQueries({ queryKey: ["inquiries"] }); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  return (
    <form onSubmit={submit} className="card max-w-xl space-y-3">
      <h3 className="text-sm font-semibold text-forest">New inquiry (partnership, request, question)</h3>
      <input className="input" placeholder="Business / farm name" aria-label="Business or farm name" required maxLength={100} value={f.msmeName} onChange={(e) => setF({ ...f, msmeName: e.target.value })} />
      <textarea className="input" rows={4} minLength={10} maxLength={1500} placeholder="Tell CAFPI what you need (at least 10 characters)..." aria-label="Message" required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <Msg {...msg} />
      <button className="btn-gold w-full sm:w-auto">Send Inquiry</button>
    </form>
  );
}

// My Inquiries (dashboard): status of every inquiry and bulk request
export function MSMEDashboard() {
  const { user } = useAuth();
  const { data: list, isLoading } = useQuery({ queryKey: ["inquiries", "mine", user?.id], queryFn: () => getMyInquiries(user!.id), enabled: !!user });
  const [open, setOpen] = useState<Inquiry | null>(null);
  const status = (useSearch({ strict: false }) as { status?: string }).status;
  const count = (s: string) => (list || []).filter((i) => i.status === s).length;
  const shown = (list || []).filter((i) => !status || i.status === status);
  return (
    <Page icon="mail" title="My Inquiries" subtitle="Tap an inquiry to read it. Status of your inquiries and bulk order requests."
      action={<div className="flex flex-wrap gap-2"><CatalogButton /><Link to="/msme/inquiry" className="btn-green px-3 py-1.5 text-xs">New inquiry</Link><Link to="/msme/bulk" className="btn-gold px-3 py-1.5 text-xs">Request bulk order</Link></div>}>
      <MsmeSupportNote />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        <Stat icon="mail" label="Total" value={list?.length} to="/msme" search={{}} /><Stat icon="clock" label="Pending" value={count("PENDING")} to="/msme" search={{ status: "PENDING" }} />
        <Stat icon="search" label="Reviewed" value={count("REVIEWED")} to="/msme" search={{ status: "REVIEWED" }} /><Stat icon="check" label="Replied" value={count("REPLIED")} to="/msme" search={{ status: "REPLIED" }} />
      </div>
      {status && <p className="text-sm text-muted-foreground">Showing {status.toLowerCase()} only. <Link to="/msme" className="text-forest underline">Show all</Link></p>}
      {isLoading ? <Loading text="Loading your inquiries..." /> : list && !shown.length ? <Empty icon="mail" text={status ? "No inquiries with this status." : "No inquiries yet. Send your first inquiry or bulk order request!"} action={status ? undefined : { to: "/msme/inquiry", label: "Submit an inquiry" }} /> : (
        <div className="w-full overflow-x-auto">
        <Table head={["Date", "Type", "Details", "Status"]}>
          {shown.map((i) => (
            <tr key={i.id} className="cursor-pointer transition hover:bg-muted" onClick={() => setOpen(i)}>
              <td className="td whitespace-nowrap">{fmtDate(i.createdAt)}</td>
              <td className="td">{i.type === "BULK_ORDER" ? "Bulk order" : "Inquiry"}</td>
              <td className="td max-w-xs break-words text-xs">{i.type === "BULK_ORDER" ? `${i.quantity} packs of ${i.productName}${i.neededBy ? ` · needed by ${fmtDate(i.neededBy)}` : ""}` : i.message}</td>
              <td className="td"><Badge value={i.status} /></td>
            </tr>
          ))}
        </Table>
        </div>
      )}
      {open && <InquiryDetailModal inquiry={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}

export function SubmitInquiry() {
  return <Page back icon="message" title="Submit Inquiry" subtitle="Ask the Business Center or CAFPI about partnerships and requests."><MsmeSupportNote className="max-w-xl" /><InquiryForm /></Page>;
}

// Request a quote for a large quantity of one product
export function BulkOrderRequest() {
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const search = useSearch({ strict: false }) as { product?: number };
  const { data: products = [] } = useProducts();
  const [f, setF] = useState({ msmeName: user?.name || "", productId: search.product ? String(search.product) : "", quantity: "50", neededBy: "", notes: "" });
  const [msg, setMsg] = useState({ text: "", error: false });
  const p = products.find((x) => String(x.id) === f.productId);
  const qty = Number(f.quantity);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createBulkRequest({ productId: Number(f.productId), quantity: qty, msmeName: f.msmeName, notes: f.notes, neededBy: f.neededBy });
      qc.invalidateQueries({ queryKey: ["inquiries"] });
      nav({ to: "/msme" });
    } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  return (
    <Page back icon="truck" title="Request Bulk Order" subtitle="Ask for a quote for large quantities (20 packs or more). Staff will review and reply." action={<CatalogButton />}>
      <MsmeSupportNote className="max-w-xl" />
      <form onSubmit={submit} className="card max-w-xl space-y-3">
        <input className="input" placeholder="Business / farm name" aria-label="Business or farm name" required maxLength={100} value={f.msmeName} onChange={(e) => setF({ ...f, msmeName: e.target.value })} />
        <select className="input" required value={f.productId} onChange={(e) => setF({ ...f, productId: e.target.value })} aria-label="Product">
          <option value="">Select product</option>
          {products.map((x) => <option key={x.id} value={x.id}>{x.name} – {peso(x.price)} each</option>)}
        </select>
        <label className="block text-xs text-muted-foreground">Quantity (packs)
          <input className="input mt-1" type="number" min="20" max="100000" required value={f.quantity} onChange={(e) => setF({ ...f, quantity: e.target.value })} />
        </label>
        <label className="block text-xs text-muted-foreground">Needed by (optional)
          <input className="input mt-1" type="date" min={new Date().toISOString().slice(0, 10)} value={f.neededBy} onChange={(e) => setF({ ...f, neededBy: e.target.value })} />
        </label>
        <textarea className="input" rows={3} maxLength={800} placeholder="Notes: packaging, delivery, resale plans..." aria-label="Notes" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        {p && qty >= 20 && <p className="text-xs text-muted-foreground">At the regular price this is about {peso(p.price * qty)}. Staff will confirm the bulk price in their reply.</p>}
        <Msg {...msg} />
        <button className="btn-gold w-full sm:w-auto">Send Quote Request</button>
      </form>
    </Page>
  );
}
