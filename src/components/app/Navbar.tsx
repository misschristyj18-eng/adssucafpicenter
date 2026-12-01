import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { dashPath, useAuth, useHome } from "@/lib/auth";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import BrandLogo from "./BrandLogo";
import Icon from "./Icon";
import NotificationBell from "./NotificationBell";

export const CATEGORIES = ["Fish Crackers", "Fish Chips", "Plant-Based Chips", "Dried Fish", "Preserves", "Beverages"];

type NavItem = { to: string; label: string; icon: string; end?: boolean; cats?: boolean; hash?: string };
// Public menu (visitors): only these six links
const PUBLIC_LINKS: NavItem[] = [
  { to: "/", label: "Home", icon: "home", end: true },
  { to: "/shop", label: "Shop", icon: "shop", cats: true },
  { to: "/", hash: "about", label: "About", icon: "info" },
  { to: "/", hash: "announcements", label: "Announcements", icon: "bell" },
  { to: "/impact", label: "Impact", icon: "globe" },
  { to: "/trace", label: "Trace a Batch", icon: "qr" },
];
// Flat customer menu (phone drawer + app sidebar): every function is one tap away, in this order.
export const CUSTOMER_MENU: NavItem[] = [
  { to: "/customer", label: "Overview", icon: "dashboard", end: true },
  { to: "/shop", label: "Shop", icon: "shop", cats: true },
  { to: "/customer/checkout", label: "Cart / Checkout", icon: "cart" },
  { to: "/customer/orders", label: "My Orders", icon: "clipboard" },
  { to: "/customer/history", label: "Order History", icon: "receipt" },
  { to: "/customer/preorder", label: "Pre-Order", icon: "clock" },
  { to: "/customer/wishlist", label: "My Wishlist", icon: "heart" },
  { to: "/customer/alerts", label: "Expiry Alerts", icon: "alert" },
  { to: "/profile", label: "My Profile", icon: "user" },
  { to: "/trace", label: "Trace a Batch", icon: "qr" },
];
const activeCls = "bg-gold font-medium text-forest-dark";
const idleCls = "text-on-brand/90 hover:bg-on-brand/10";

// Two modes:
//  - public mode (no onMenu): brand + links + slide-out menu with shop categories
//  - app mode (onMenu): the sidebar is the menu, so only brand + account actions show
export default function Navbar({ onMenu }: { onMenu?: () => void }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [loc.pathname, loc.hash, loc.searchStr]);

  const home = useHome();
  // Customers shop first: Shop is the prominent link, Dashboard stays one tap away.
  const links: NavItem[] = user
    ? user.role === "CUSTOMER"
      ? [{ to: "/shop", label: "Shop", icon: "shop", cats: true }, { to: dashPath(user.role), label: "Overview", icon: "dashboard", end: true }, { to: "/customer/checkout", label: "Cart", icon: "cart" }, { to: "/trace", label: "Trace a Batch", icon: "qr" }]
      : [{ to: home, label: "Dashboard", icon: "dashboard", end: true }, { to: "/shop", label: "Shop", icon: "shop", cats: true }, { to: "/trace", label: "Trace a Batch", icon: "qr" }]
    : PUBLIC_LINKS;
  const drawerLinks = user?.role === "CUSTOMER" ? CUSTOMER_MENU : links;
  const [catsOpen, setCatsOpen] = useState(false);
  const doLogout = async () => { await logout(); setDrawer(false); nav({ to: "/login", replace: true }); };
  const base = "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition";

  const NavL = ({ l, className, onClick }: { l: NavItem; className: string; onClick?: () => void }) =>
    l.hash ? (
      <Link to="/" hash={l.hash} onClick={onClick} className={cn(className, idleCls)}><Icon name={l.icon} size={16} />{l.label}</Link>
    ) : (
      <Link to={l.to as "/"} onClick={onClick} activeOptions={{ exact: !!l.end, includeSearch: false }} activeProps={{ className: activeCls }} inactiveProps={{ className: idleCls }} className={className}>
        <Icon name={l.icon} size={16} />{l.label}
      </Link>
    );

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-on-brand/10 bg-forest text-on-brand">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <button className={cn("shrink-0 rounded-lg p-1.5 hover:bg-on-brand/10", onMenu ? "md:hidden" : "xl:hidden")} onClick={onMenu || (() => setDrawer(true))} aria-label="Open menu"><Icon name="menu" size={22} /></button>
            <Link to={home as "/"} className="flex shrink-0 items-center gap-2" aria-label="ADSSU CAFPI Business Center home">
              <BrandLogo className="shrink-0" />
              <span className="shrink-0 whitespace-nowrap text-sm font-bold leading-tight md:hidden">ADSSU CAFPI</span>
              <span className="hidden whitespace-nowrap text-sm font-semibold leading-tight md:block">ADSSU CAFPI Business Center</span>
            </Link>
          </div>
          {!onMenu && (
            <nav className="hidden items-center gap-0.5 xl:flex">
              {links.map((l) => <NavL key={l.label} l={l} className={base} />)}
            </nav>
          )}
          <div className="flex shrink-0 items-center gap-1.5 text-xs sm:gap-2">
            {user ? (
              <>
                <NotificationBell />
                <span className="hidden max-w-[9rem] truncate 2xl:inline">{user.name}</span>
                <button className="btn-gold px-2.5 py-1.5 sm:px-3" onClick={doLogout} aria-label="Logout"><Icon name="logout" size={14} /><span className="hidden sm:inline">Logout</span></button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-gold px-2.5 py-1.5 sm:px-3">Login</Link>
                <Link to="/register" className="btn-on-brand px-2.5 py-1.5 sm:px-3">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {!onMenu && (
        <>
          {drawer && <div className="fixed inset-0 z-40 bg-overlay xl:hidden" onClick={() => setDrawer(false)} />}
          <aside className={cn("fixed inset-y-0 left-0 z-50 w-72 transform overflow-y-auto bg-forest text-on-brand transition-transform duration-200 xl:hidden", drawer ? "translate-x-0" : "-translate-x-full")} aria-hidden={!drawer}>
            <div className="flex items-center justify-between border-b border-on-brand/10 p-4">
              <span className="flex items-center gap-2"><BrandLogo /><span className="font-semibold text-gold">ADSSU CAFPI</span></span>
              <button onClick={() => setDrawer(false)} aria-label="Close menu"><Icon name="close" size={22} /></button>
            </div>
            <nav className="space-y-1 p-3">
              {drawerLinks.map((l) => (
                <div key={l.label}>
                  <div className="flex items-center gap-1">
                    <div className="flex-1"><NavL l={l} className="flex items-center gap-4 rounded-lg px-4 py-2.5 text-sm" onClick={() => setDrawer(false)} /></div>
                    {l.cats && <button onClick={() => setCatsOpen((v) => !v)} aria-expanded={catsOpen} aria-label="Show shop categories" className="rounded-lg p-2 hover:bg-on-brand/10"><ChevronDown size={18} className={cn("transition-transform", catsOpen && "rotate-180")} /></button>}
                  </div>
                  {l.cats && catsOpen && (
                    <div className="ml-9 mt-1 space-y-0.5 border-l border-on-brand/20 pl-3">
                      {CATEGORIES.map((c) => <Link key={c} to="/shop" search={{ category: c }} onClick={() => setDrawer(false)} className="block rounded-md px-2 py-1.5 text-sm text-on-brand/80 hover:bg-on-brand/10 hover:text-on-brand">{c}</Link>)}
                    </div>
                  )}
                </div>
              ))}
              <div className="mt-3 space-y-2 border-t border-on-brand/10 pt-3">
                {user
                  ? <button onClick={doLogout} className="flex w-full items-center gap-4 rounded-lg px-4 py-2.5 text-sm text-on-brand/90 hover:bg-on-brand/10"><Icon name="logout" size={18} />Logout</button>
                  : <><Link to="/login" className="btn-gold w-full">Login</Link><Link to="/register" className="btn-on-brand w-full">Register</Link></>}
              </div>
            </nav>
          </aside>
        </>
      )}
    </>
  );
}
