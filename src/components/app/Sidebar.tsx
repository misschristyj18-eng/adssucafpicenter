import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getUnreadMessages } from "@/lib/api";
import { useAuth, useHome } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import BrandLogo from "./BrandLogo";
import Icon from "./Icon";
import { CATEGORIES, CUSTOMER_MENU } from "./Navbar";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

type Item = { section?: string; to?: string; label?: string; icon?: string; end?: boolean; badge?: boolean; cats?: boolean };
const S = (section: string): Item => ({ section });
const L = (to: string, label: string, icon: string, end = false, extra: Partial<Item> = {}): Item => ({ to, label, icon, end, ...extra });
const MSGS = L("/messages", "Messages", "message", false, { badge: true }); // internal chat: Admin, Staff, Production, MSME (never customers)

// MY WORKSPACE: what each role manages. Staff and Production do not overlap.
export const WORKSPACE: Record<Role, Item[]> = {
  CUSTOMER: CUSTOMER_MENU.map((it) => L(it.to, it.label, it.icon, !!it.end, { cats: !!it.cats })),
  MSME: [L("/msme", "My Inquiries", "mail", true), L("/msme/inquiry", "Submit Inquiry", "edit"), L("/msme/bulk", "Request Bulk Order", "truck"), MSGS],
  STAFF: [L("/staff", "Dashboard", "dashboard", true), L("/staff/products", "Manage Products", "box"), L("/staff/orders", "Orders", "cart"), L("/staff/pickup", "Verify Pickup", "check"), L("/staff/inquiries", "Inquiry Desk", "mail"), MSGS, L("/staff/vouchers", "Manage Vouchers", "tag"), L("/staff/reports", "Sales Report", "chart"), L("/staff/content", "Site Content", "report")],
  PROD_STAFF: [L("/prod", "Dashboard", "dashboard", true), L("/prod/planner", "Pre-Order Planner", "clipboard"), L("/prod/qr", "Batches & QR", "qr"), L("/prod/inventory", "Inventory / Stock", "stock"), L("/prod/alerts", "Expiry Alerts", "alert"), MSGS],
  ADMIN: [L("/admin", "Dashboard", "dashboard", true), L("/admin/users", "Users & Settings", "people"), L("/admin/activity", "Activity Logs", "activity"), L("/staff/vouchers", "Manage Vouchers", "tag"), L("/admin/reports", "Sales Report", "chart"), MSGS,
    S("Business Center"), L("/staff/products", "Manage Products", "box"), L("/staff/orders", "Orders", "cart"), L("/staff/pickup", "Verify Pickup", "check"), L("/staff/inquiries", "Inquiry Desk", "mail"), L("/staff/content", "Site Content", "report"),
    S("Production"), L("/prod/planner", "Pre-Order Planner", "clipboard"), L("/prod/qr", "Batches & QR", "qr"), L("/prod/inventory", "Inventory / Stock", "stock")],
};
// EXPLORE: public features, available to everyone who is logged in
// Customers already have Shop at the top of My Workspace, so it is not repeated under Explore.
const explore = (role: Role): Item[] => [
  ...(role === "CUSTOMER" ? [] : [L("/shop", role === "MSME" ? "Browse Products" : "Shop", "shop", false, { cats: role === "MSME" })]),
  L("/trace", "Trace a Batch", "qr"), L("/journey", "Product Journey", "journey"), L("/impact", "Impact", "globe"), L("/ideas", "Idea Wall", "bulb"),
];
const ACCOUNT = [L("/notifications", "Notifications", "bell"), L("/profile", "My Profile", "user")];
const CHAT_ROLES: Role[] = ["ADMIN", "STAFF", "PROD_STAFF", "MSME"];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const home = useHome();
  const nav = useNavigate();
  const chatRole = !!user && CHAT_ROLES.includes(user.role);
  const { data: unread = 0 } = useQuery({ queryKey: ["msg-unread", user?.id], queryFn: () => getUnreadMessages(user!.id), enabled: chatRole, refetchInterval: 15000 });

  // Customers get a flat menu: every function is a top-level link, no sections or dropdowns to open first.
  const items: Item[] = user
    ? user.role === "CUSTOMER"
      ? [...WORKSPACE.CUSTOMER, S("Explore"), ...explore("CUSTOMER").filter((it) => it.to !== "/trace"), L("/notifications", "Notifications", "bell")]
      : [S("My Workspace"), ...(WORKSPACE[user.role] || []), S("Explore"), ...explore(user.role), S("Account"), ...ACCOUNT]
    : [];
  const [catsOpen, setCatsOpen] = useState(false);
  const base = "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition-all duration-200";
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-overlay md:hidden" onClick={onClose} />}
      <aside className={cn("fixed inset-y-0 left-0 z-50 w-72 transform overflow-y-auto bg-forest text-on-brand transition-transform duration-200 md:sticky md:top-0 md:z-10 md:h-screen md:w-64 md:shrink-0 md:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <Link to={home as "/"} onClick={onClose} className="flex items-center gap-2 border-b border-on-brand/10 p-4" aria-label="Go to my dashboard">
          <BrandLogo />
          <span className="leading-tight"><span className="block text-base font-semibold text-gold">ADSSU CAFPI</span><span className="block text-xs text-on-brand/70">Business Center</span></span>
        </Link>
        <nav className="space-y-1 p-3 pb-6">
          {items.map((it, i) => it.section ? (
            <p key={i} className="px-4 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-wider text-on-brand/50">{it.section}</p>
          ) : (
            <div key={it.to! + it.label} className={it.cats ? "flex flex-wrap items-center" : undefined}>
              <Link to={it.to as "/"} onClick={onClose} activeOptions={{ exact: !!it.end, includeSearch: false }}
                activeProps={{ className: "bg-gold font-medium text-forest-dark shadow-sm" }} inactiveProps={{ className: "text-on-brand/90 hover:translate-x-0.5 hover:bg-on-brand/10" }} className={cn(base, it.cats && "flex-1")}>
                <Icon name={it.icon!} size={18} />
                <span className="flex-1">{it.label}</span>
                {it.badge && unread > 0 && <span className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-[11px] font-semibold leading-5 text-on-brand" aria-label={`${unread} unread messages`}>{unread > 9 ? "9+" : unread}</span>}
              </Link>
              {it.cats && <button onClick={() => setCatsOpen((v) => !v)} aria-expanded={catsOpen} aria-label="Show shop categories" className="ml-1 rounded-lg p-2 text-on-brand/90 hover:bg-on-brand/10"><ChevronDown size={18} className={cn("transition-transform", catsOpen && "rotate-180")} /></button>}
              {it.cats && catsOpen && (
                <div className="basis-full ml-9 mt-1 space-y-0.5 border-l border-on-brand/20 pl-3">
                  {CATEGORIES.map((c) => <Link key={c} to="/shop" search={{ category: c }} onClick={onClose} className="block rounded-md px-2 py-1.5 text-sm text-on-brand/80 transition hover:bg-on-brand/10 hover:text-on-brand">{c}</Link>)}
                </div>
              )}
            </div>
          ))}
          {user && <button onClick={async () => { await logout(); onClose(); nav({ to: "/login", replace: true }); }} className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm text-on-brand/90 transition-all duration-200 hover:bg-on-brand/10 active:scale-95"><Icon name="logout" size={18} />Logout</button>}
        </nav>
      </aside>
    </>
  );
}
