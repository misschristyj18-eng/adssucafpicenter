import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getSite } from "@/lib/api";
import { useHome } from "@/lib/auth";
import type { ReactNode } from "react";
import BrandLogo from "./BrandLogo";
import Icon from "./Icon";
import OfficialLinks from "./OfficialLinks";

// minimal=true is used inside dashboards (logged in): no repeated public links.
export default function Footer({ minimal = false }: { minimal?: boolean }) {
  const home = useHome();
  const { data } = useQuery({ queryKey: ["site"], queryFn: getSite, enabled: !minimal });
  const s = data?.settings;
  const year = new Date().getFullYear();
  if (minimal) return <footer className="border-t border-border bg-card px-4 py-3 text-center text-xs text-muted-foreground">© {year} Agusan del Sur State University – CAFPI Business Center. Student prototype; some records are demo data.</footer>;
  const L = ({ to, children }: { to: string; children: ReactNode }) => <Link className="block hover:text-gold" to={to as "/"}>{children}</Link>;
  return (
    <footer className="bg-forest text-on-brand">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <Link to={home as "/"} className="flex items-center gap-3"><BrandLogo size="footer" /><p className="text-base font-semibold leading-tight text-gold">ADSSU CAFPI<span className="block text-xs font-normal text-on-brand/70">Business Center</span></p></Link>
          <p className="mt-1 text-xs text-on-brand/80">Business Center product showcase and ordering system for products of the Center for Agri-Food Processing and Innovation.</p>
        </div>
        <div className="space-y-1 text-xs text-on-brand/80"><p className="text-sm font-medium text-on-brand">Shop</p><L to="/shop">All products</L><L to="/journey">Product journeys</L><L to="/trace">Trace a batch</L></div>
        <div className="space-y-1 text-xs text-on-brand/80"><p className="text-sm font-medium text-on-brand">Community</p><L to="/ideas">Idea Wall</L><L to="/impact">Impact dashboard</L><L to="/register">Become an MSME partner</L></div>
        <div className="space-y-1 text-xs text-on-brand/80">
          <p className="text-sm font-medium text-on-brand">Account and contact</p>
          <L to="/login">Login</L><L to="/register">Register</L>
          <p className="flex items-start gap-2 pt-1"><Icon name="pin" size={14} className="mt-0.5" />{s?.address || "Agusan del Sur State University"}</p>
          {s?.phone && <p className="flex items-center gap-2"><Icon name="phone" size={14} />{s.phone}</p>}
          {s?.email && <p className="flex items-center gap-2"><Icon name="mail" size={14} />{s.email}</p>}
          {s?.hours && <p className="flex items-center gap-2"><Icon name="clock" size={14} />{s.hours}</p>}
        </div>
        <div className="space-y-1 text-xs text-on-brand/80"><p className="text-sm font-medium text-on-brand">Official pages and locations</p><OfficialLinks /></div>
      </div>
      <p className="border-t border-on-brand/10 px-4 py-3 text-center text-[11px] text-on-brand/60">© {year} Agusan del Sur State University. Student prototype; some records are demo data.</p>
    </footer>
  );
}
