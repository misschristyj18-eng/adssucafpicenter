import { useState } from "react";
import { fmtDate } from "@/lib/format";
import { useAnalytics } from "@/lib/hooks";
import type { Range } from "@/lib/analytics";
import BarChart from "@/components/app/BarChart";
import { ReportButtons, kFormat } from "@/components/app/SalesDashboard";
import { Page, Table, Tabs, Stat, Msg, Empty, peso, Loading } from "@/components/app/ui";

// Detailed sales report (opened from the Revenue / Sales cards)
export default function SalesReport() {
  const { data: a, error } = useAnalytics();
  const [range, setRange] = useState<Range>("daily");
  if (error && !a) return <Msg text={error} error />;
  if (!a) return <Loading text="Loading report..." />;
  const rows = a[range];
  return (
    <Page back icon="report" title="Sales Report" subtitle="Completed orders only. Sample data may include demo records.">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
        <Stat icon="dollar" label="Today" value={peso(a.summary.today)} /><Stat icon="chart" label="This week" value={peso(a.summary.thisWeek)} />
        <Stat icon="chart" label="This month" value={peso(a.summary.thisMonth)} /><Stat icon="clipboard" label="Completed orders" value={a.summary.completedOrders} />
      </div>
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-forest">Sales by period</h3><Tabs value={range} onChange={setRange} options={[["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]]} /></div>
        <BarChart data={rows.map((d) => ({ label: d.label, value: d.sales }))} format={kFormat} />
        <ReportButtons range={range} data={a} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Table head={["Period", "Orders", "Sales"]}>
          {[...rows].reverse().map((r) => <tr key={r.label}><td className="td">{r.label}</td><td className="td">{r.orders}</td><td className="td font-medium">{peso(r.sales)}</td></tr>)}
        </Table>
        <Table head={["Best seller", "Packs", "Revenue"]}>
          {a.best.map((b) => <tr key={b.name}><td className="td">{b.name}</td><td className="td">{b.qty}</td><td className="td font-medium">{peso(b.revenue)}</td></tr>)}
        </Table>
      </div>
      <h3 className="text-sm font-semibold text-forest">Completed transactions (latest 50)</h3>
      {!a.transactions.length ? <Empty text="No completed sales yet." /> : (
        <Table head={["Code", "Customer", "Product", "Qty", "Amount", "Completed"]}>
          {a.transactions.map((t) => <tr key={t.id}><td className="td font-medium">{t.code}</td><td className="td">{t.customer}</td><td className="td">{t.product}</td><td className="td">{t.quantity}</td><td className="td">{peso(t.amount)}</td><td className="td whitespace-nowrap">{fmtDate(t.completedAt)}</td></tr>)}
        </Table>
      )}
    </Page>
  );
}
