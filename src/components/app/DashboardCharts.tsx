import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Analytics } from "@/lib/analytics";
import { peso } from "@/lib/format";
import Icon from "./Icon";

const short = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const axis = { fontSize: 11, fill: "var(--muted-foreground)" };
const tip = { contentStyle: { borderRadius: 8, border: "1px solid var(--border)", background: "var(--card)", fontSize: 12 } };

// Line chart (sales over the past 7 days) and bar chart (top 3 best-sellers)
export default function DashboardCharts({ data }: { data: Analytics }) {
  const week = data.daily.slice(-7).map((d) => ({ day: short(d.label), sales: d.sales }));
  const top = data.best.slice(0, 3).map((b) => ({ name: b.name.length > 18 ? `${b.name.slice(0, 17)}…` : b.name, full: b.name, qty: b.qty }));
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <div className="card min-w-0">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="chart" circle size={26} />Sales, past 7 days</h3>
        <div className="h-60 w-full" aria-label="Line chart of sales for the past 7 days" role="img">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={week} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" tick={axis} tickLine={false} axisLine={false} />
              <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))} />
              <Tooltip {...tip} formatter={(v: number) => [peso(v), "Sales"]} />
              <Line type="monotone" dataKey="sales" stroke="var(--chart-1)" strokeWidth={3} dot={{ r: 4, fill: "var(--chart-2)", stroke: "var(--chart-1)" }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card min-w-0">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="star" circle size={26} />Top 3 best-sellers</h3>
        {!top.length ? <p className="text-sm text-muted-foreground">No completed sales yet.</p> : (
          <div className="h-60 w-full" aria-label="Bar chart of the top 3 best-selling products" role="img">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} interval={0} />
                <YAxis tick={axis} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
                <Tooltip {...tip} formatter={(v: number) => [`${v} packs`, "Sold"]} labelFormatter={(_, p) => p?.[0]?.payload?.full ?? ""} cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="qty" fill="var(--chart-2)" radius={[6, 6, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
