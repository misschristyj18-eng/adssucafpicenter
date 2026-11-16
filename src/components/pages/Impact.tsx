import { useQuery } from "@tanstack/react-query";
import { getImpact } from "@/lib/api";
import Icon from "@/components/app/Icon";
import { Page, Stat, Loading } from "@/components/app/ui";
import ImpactFigures, { IMPACT_SUBTEXT } from "@/components/app/ImpactFigures";

// Public Impact Dashboard (simple bars, no chart library needed)
export default function Impact() {
  const { data: d } = useQuery({ queryKey: ["impact"], queryFn: getImpact });
  if (!d) return <Loading text="Loading impact data..." />;
  const max = Math.max(1, ...d.top.map((t) => t.qty));
  return (
    <Page back icon="globe" title="Impact Dashboard" subtitle={IMPACT_SUBTEXT}>
      <ImpactFigures />
      <h3 className="pt-2 text-sm font-semibold text-forest">From the ordering system (sample data)</h3>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat icon="box" label="Products" value={d.products} /><Stat icon="check" label="Market-ready" value={d.marketReady} />
        <Stat icon="bulb" label="In development" value={d.inDevelopment} /><Stat icon="leaf" label="Local source areas" value={d.localSources} />
        <Stat icon="qr" label="Batches produced" value={d.batches} /><Stat icon="cart" label="Packs ordered" value={d.packs} />
        <Stat icon="people" label="Customers" value={d.customers} /><Stat icon="bulb" label="Community ideas" value={d.ideas} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="chart" circle size={26} />Top products by packs ordered</h3>
          {!d.top.length && <p className="text-xs text-muted-foreground">No orders yet.</p>}
          {d.top.map((t) => (
            <div key={t.name} className="mb-2"><div className="flex justify-between text-xs"><span>{t.name}</span><b>{t.qty}</b></div><div className="h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-gold" style={{ width: `${(t.qty / max) * 100}%` }} /></div></div>
          ))}
        </div>
        <div className="card">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-forest"><Icon name="leaf" circle size={26} />Local resources used</h3>
          {d.sources.map((s, i) => <p key={i} className="border-b border-border py-1 text-xs last:border-0"><b>{s.sourceMaterial}</b> <span className="text-muted-foreground">· {s.sourceLocation}</span></p>)}
        </div>
      </div>
    </Page>
  );
}
