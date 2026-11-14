import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { errMsg, getVouchers, saveVoucher, setVoucherActive } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { Voucher } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Page, Table, Empty, Msg, Loading } from "@/components/app/ui";

// Manage Vouchers (Staff and Admin): create promo codes and turn them on or off
export default function ManageVouchers() {
  const { data: list, isLoading, refetch } = useQuery({ queryKey: ["vouchers"], queryFn: getVouchers });
  const [f, setF] = useState({ code: "", percent: "10" });
  const [msg, setMsg] = useState({ text: "", error: false });
  const [busy, setBusy] = useState(false);
  const create = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await saveVoucher(f.code, Number(f.percent)); setMsg({ text: `Promo code ${f.code} created.`, error: false }); setF({ code: "", percent: "10" }); refetch(); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
    setBusy(false);
  };
  const toggle = async (v: Voucher) => {
    try { await setVoucherActive(v.id, !v.isActive); setMsg({ text: `${v.code} is now ${v.isActive ? "inactive" : "active"}.`, error: false }); refetch(); }
    catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  return (
    <Page back icon="tag" title="Manage Vouchers" subtitle="Create promo codes for customers, for example ADSSU10 for 10% off. Turn a code off to stop it from working.">
      <form onSubmit={create} className="card grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
        <label className="block text-xs text-muted-foreground">Promo code
          <input className="input mt-1 uppercase" required minLength={3} maxLength={20} pattern="[A-Za-z0-9]{3,20}" placeholder="ADSSU10" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
        </label>
        <label className="block text-xs text-muted-foreground">Discount (%)
          <input className="input mt-1" type="number" required min={1} max={100} value={f.percent} onChange={(e) => setF({ ...f, percent: e.target.value })} />
        </label>
        <button className="btn-gold" disabled={busy}>{busy ? "Creating..." : "Create Code"}</button>
        <div className="sm:col-span-3"><Msg {...msg} /></div>
      </form>
      {isLoading ? <Loading text="Loading promo codes..." /> : !list?.length ? <Empty icon="tag" text="No promo codes yet. Create your first one above." /> : (
        <Table head={["Code", "Discount", "Created", "Status", ""]}>
          {list.map((v) => (
            <tr key={v.id}>
              <td className="td font-semibold tracking-wider text-forest">{v.code}</td>
              <td className="td">{v.discountPercentage}% off</td>
              <td className="td whitespace-nowrap">{fmtDate(v.createdAt)}</td>
              <td className="td"><span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", v.isActive ? "bg-success-soft text-success" : "bg-secondary text-muted-foreground")}>{v.isActive ? "Active" : "Inactive"}</span></td>
              <td className="td">
                <button type="button" role="switch" aria-checked={v.isActive} aria-label={`${v.isActive ? "Turn off" : "Turn on"} ${v.code}`} onClick={() => toggle(v)}
                  className={cn("relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition", v.isActive ? "bg-forest" : "bg-border")}>
                  <span className={cn("inline-block h-5 w-5 rounded-full bg-card shadow transition", v.isActive ? "translate-x-5" : "translate-x-0.5")} />
                </button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Page>
  );
}
