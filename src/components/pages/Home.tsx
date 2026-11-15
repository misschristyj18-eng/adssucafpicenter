import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { fmtDate } from "@/lib/format";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import hero from "@/assets/hero-business-center.jpg.asset.json";
import { getImpact, getSite } from "@/lib/api";
import { useProducts } from "@/lib/hooks";
import Icon from "@/components/app/Icon";
import ProductCard from "@/components/app/ProductCard";
import { DemoTag, Stat } from "@/components/app/ui";

const Section = ({ id, title, icon, children, action }: { id?: string; title: string; icon: string; children: ReactNode; action?: ReactNode }) => (
  <section id={id} className="scroll-mt-20 space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-forest md:text-xl"><Icon name={icon} circle size={30} />{title}</h2>{action}
    </div>
    {children}
  </section>
);

// Public landing page. Visitors see this; logged-in users are redirected to their dashboard.
export default function Home() {
  const { data: products = [] } = useProducts();
  const { data: site } = useQuery({ queryKey: ["site"], queryFn: getSite });
  const { data: impact } = useQuery({ queryKey: ["impact"], queryFn: getImpact });
  const [code, setCode] = useState("");
  const loc = useLocation();
  const nav = useNavigate();
  // Navbar links "About" and "Announcements" (/#about, /#announcements)
  useEffect(() => {
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash)?.scrollIntoView({ behavior: "smooth" }), 150);
  }, [loc.hash, products.length]);

  const best = useMemo(() => [...products].filter((p) => p.status === "MARKET_READY").sort((a, b) => b.popularity - a.popularity || Number(b.featured) - Number(a.featured)).slice(0, 4), [products]);
  const announcements = site?.announcements || [];
  const trace = (e: FormEvent) => { e.preventDefault(); if (code.trim()) nav({ to: "/trace/$batchCode", params: { batchCode: code.trim() } }); };

  return (
    <div className="space-y-10 md:space-y-12">
      <section className="relative overflow-hidden rounded-2xl bg-forest bg-cover bg-center text-on-brand" style={{ backgroundImage: `url(${hero.url})` }}>
        <div className="absolute inset-0 bg-gradient-to-r from-forest/90 to-forest/40" />
        <div className="relative flex min-h-[26rem] flex-col justify-center gap-6 p-6 md:min-h-[32rem] md:p-12">
          <div className="max-w-xl space-y-4">
            <span className="inline-block rounded-full bg-on-brand/15 px-3 py-1 text-xs">Agusan del Sur State University</span>
            <h1 className="text-3xl font-semibold leading-tight md:text-5xl">From local farms to your table</h1>
            <p className="text-sm text-on-brand/90 md:text-lg">Discover locally sourced snacks and food products crafted by CAFPI, with every batch traceable back to our farmers.</p>
            <div className="flex flex-wrap gap-2">
              <Link to="/shop" className="btn-gold px-6 py-2.5 text-base"><Icon name="shop" size={18} />Shop Now</Link>
              <Link to="/trace" className="btn-on-brand px-6 py-2.5 text-base"><Icon name="qr" size={18} />Trace a batch</Link>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-on-brand/90">
            {([["clock", "Fast pickup"], ["shield", "Secure ordering"], ["qr", "Traceable batches"]] as const).map(([i, t]) => <span key={t} className="flex items-center gap-2"><Icon name={i} circle size={30} className="bg-gold! text-forest-dark!" />{t}</span>)}
          </div>
        </div>
      </section>

      <Section title="Best sellers" icon="star" action={<Link to="/shop" className="text-sm font-medium text-forest underline">View Shop</Link>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {best.map((p) => <ProductCard key={p.id} product={p} onView={(x) => nav({ to: "/shop", search: { product: x.id } })} />)}
        </div>
        <div className="text-center"><Link to="/shop" className="btn-green px-6">View Shop</Link></div>
      </Section>

      <Section id="about" title="About CAFPI" icon="info">
        <p className="card text-sm leading-relaxed text-muted-foreground md:text-base">{site?.settings.about || "The Center for Agri-Food Processing and Innovation (CAFPI) of Agusan del Sur State University develops and commercializes agri-food products."}</p>
      </Section>

      <Section id="announcements" title="Latest announcements" icon="bell">
        {site && !announcements.length && <p className="card text-sm text-muted-foreground">No announcements yet.</p>}
        <div className="grid gap-4 md:grid-cols-3">
          {announcements.slice(0, 3).map((a) => (
            <article key={a.id} className="card flex flex-col">
              <div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold text-forest">{a.title}</h3>{a.isDemo && <DemoTag />}</div>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{a.body}</p>
              <p className="mt-2 text-xs text-muted-foreground">{fmtDate(a.createdAt)}</p>
            </article>
          ))}
        </div>
      </Section>

      <section className="space-y-4 rounded-2xl bg-gradient-to-br from-forest to-forest-light p-5 text-on-brand md:p-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold md:text-xl"><Icon name="globe" size={22} className="text-gold" />Impact and traceability</h2>
            <p className="text-sm text-on-brand/80">Real numbers from the system (sample data) and a quick way to check any pack.</p>
          </div>
          <Link to="/impact" className="text-sm font-medium text-gold underline">Open Impact Dashboard</Link>
        </div>
        <div className="grid grid-cols-2 gap-4 text-foreground md:grid-cols-4 md:gap-6">
          <Stat icon="leaf" label="Local source areas" value={impact?.localSources} /><Stat icon="check" label="Market-ready products" value={impact?.marketReady} />
          <Stat icon="qr" label="Batches produced" value={impact?.batches} /><Stat icon="cart" label="Packs ordered" value={impact?.packs} />
        </div>
        <form onSubmit={trace} className="flex flex-col gap-2 rounded-xl bg-card p-3 text-foreground sm:flex-row sm:items-center">
          <span className="flex items-center gap-2 text-sm font-medium text-forest"><Icon name="qr" circle size={30} />Trace a batch</span>
          <input className="input flex-1" placeholder="Enter batch code (try CCM-DEMO-001)" value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} aria-label="Batch code" />
          <button className="btn-gold sm:px-6">Trace</button>
        </form>
      </section>
    </div>
  );
}
