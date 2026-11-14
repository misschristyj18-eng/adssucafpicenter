import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useAnalytics } from "@/lib/hooks";
import type { Analytics, Range } from "@/lib/analytics";
import { salesExcel, salesPdf } from "@/lib/reports";
import Icon from "./Icon";
import BarChart from "./BarChart";
import DashboardCharts from "./DashboardCharts";
import { Stat, Table, Badge, Empty, Tabs, Msg, StatusTag, peso, Loading } from "./ui";

export const kFormat = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

// PDF and Excel download buttons for the selected range
export function ReportButtons({ range, data }: { range: Range; data: Analytics }) {
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const download = async (format: "pdf" | "xlsx") => {
    setBusy(format); setErr("");
    try { await (format === "pdf" ? salesPdf(data, range) : salesExcel(data, range)); } catch { setErr("Could not create the report. Please try again."); }
    setBusy("");
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Download {range} report:</span>
      <button className="btn-green px-3 py-1.5 text-xs" disabled={!!busy} onClick={() => download("pdf")}><Icon name="download" size={14} />{busy === "pdf" ? "Preparing..." : "PDF"}</button>
      <button className="btn-ghost px-3 py-1.5 text-xs" disabled={!!busy} onClick={() => download("xlsx")}><Icon name="download" size={14} />{busy === "xlsx" ? "Preparing..." : "Excel"}</button>
      <Msg text={err} error />
    </div>
  );
}

// Shared by the Staff and Admin dashboards. Every number comes from the database and every card is a link.
export default function SalesDashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const reports = user?.role === "ADMIN" ? "/admin/reports" : "/staff/reports";
  const { data: a, error } = useAnalytics();
  const [range, setRange] = useState<Range>("daily");
  if (error && !a) return <Msg text={error} error />;
  if (!a) return <Loading text="Loading dashboard..." />;
  const s = a.summary;
  const series = a[range].map((d) => ({ label: d.label, value: d.sales }));
  const openOrder = (code: string) => nav({ to: "/staff/orders", search: { code } });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        <Stat icon="dollar" label="Sales today" value={peso(s.today)} to={reports} /><Stat icon="chart" label="This week" value={peso(s.thisWeek)} to={reports} />
        <Stat icon="chart" label="This month" value={peso(s.thisMonth)} to={reports} /><Stat icon="dollar" label="All completed sales" value={peso(s.totalSales)} to={reports} />
        <Stat icon="clipboard" label="Pending orders" value={s.pendingOrders} to="/staff/orders" search={{ status: "PENDING" }} /><Stat icon="alert" label="Low stock" value={s.lowStockCount} to="/staff/products" search={{ filter: "low" }} />
        <Stat icon="mail" label="Open inquiries" value={s.pendingInquiries} to="/staff/inquiries" /><Stat icon="box" label="Inventory value" value={peso(s.inventoryValue)} to="/staff/products" />
      </div>
      <DashboardCharts data={a} />
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="chart" circle size={26} />Sales analytics</h3>
          <Tabs value={range} onChange={setRange} options={[["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]]} />
        </div>
        <BarChart data={series} format={kFormat} />
        <ReportButtons range={range} data={a} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="star" circle size={26} />Best-selling products</h3>
          {!a.best.length && <p className="text-sm text-muted-foreground">No completed sales yet.</p>}
          {a.best.map((b, i) => <div key={b.name} className="flex justify-between gap-2 border-b border-border py-1.5 text-sm last:border-0"><span>{i + 1}. {b.name}</span><span className="shrink-0 text-muted-foreground">{b.qty} packs · {peso(b.revenue)}</span></div>)}
        </div>
        <div className="card">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-danger"><Icon name="alert" size={16} />Low-stock alerts</h3>
          {!a.lowStock.length && <p className="text-sm text-muted-foreground">All market-ready products are well stocked.</p>}
          {a.lowStock.map((p) => <div key={p.id} className="flex justify-between border-b border-border py-1.5 text-sm last:border-0"><span>{p.name}</span><b className={p.stock === 0 ? "text-destructive" : "text-warning"}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</b></div>)}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-forest">Inventory overview</h3>
        <Table head={["Product", "Status", "Stock", "Price", "Value"]}>
          {a.inventory.map((p) => (
            <tr key={p.id} className={p.low ? "bg-warning-soft/60" : ""}>
              <td className="td font-medium">{p.name}</td><td className="td"><StatusTag status={p.status} /></td>
              <td className="td">{p.stock}{p.low && <span className="ml-1 text-xs text-destructive">low</span>}</td><td className="td whitespace-nowrap">{peso(p.price)}</td><td className="td whitespace-nowrap">{peso(p.value)}</td>
            </tr>
          ))}
        </Table>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold text-forest">Pending orders</h3><Link to="/staff/orders" search={{ status: "PENDING" }} className="text-xs text-forest underline">Manage</Link></div>
          {!a.pending.length ? <Empty text="No pending orders." /> : (
            <Table head={["Code", "Customer", "Product", "Qty"]}>
              {a.pending.map((o) => <tr key={o.id} className="cursor-pointer transition hover:bg-muted" onClick={() => openOrder(o.code)}><td className="td font-medium">{o.code}</td><td className="td">{o.customer}</td><td className="td">{o.product}</td><td className="td">{o.quantity}</td></tr>)}
            </Table>
          )}
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold text-forest">Recent transactions</h3><Link to={reports as "/"} className="text-xs text-forest underline">Full report</Link></div>
          {!a.recent.length ? <Empty /> : (
            <Table head={["Code", "Product", "Amount", "Status"]}>
              {a.recent.map((o) => <tr key={o.id} className="cursor-pointer transition hover:bg-muted" onClick={() => openOrder(o.code)}><td className="td font-medium">{o.code}</td><td className="td">{o.product} x {o.quantity}</td><td className="td whitespace-nowrap">{peso(o.amount)}</td><td className="td"><Badge value={o.status} /></td></tr>)}
            </Table>
          )}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Prototype note: the sample database includes demo sales records so the charts have data.</p>
    </div>
  );
}
