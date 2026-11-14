import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getNotifications, getUnreadCount, markAllRead, markRead } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ago } from "@/lib/format";
import type { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "./Icon";

export const TYPE_ICON: Record<string, string> = { NEW_ORDER: "cart", ORDER_STATUS: "clipboard", LOW_STOCK: "alert", EXPIRING: "clock", NEW_INQUIRY: "mail" };

export default function NotificationBell() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const nav = useNavigate();
  const { data: unread = 0, refetch } = useQuery({ queryKey: ["notif-unread", user?.id], queryFn: getUnreadCount, enabled: !!user, refetchInterval: 30000 });

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) { const data = await getNotifications(user?.role); setItems(data.items.slice(0, 8)); qc.setQueryData(["notif-unread", user?.id], data.unread); }
  };
  const go = async (n: Notification) => {
    if (!n.read) await markRead(n.id);
    setOpen(false);
    refetch();
    qc.invalidateQueries({ queryKey: ["notifications"] });
    if (n.link) nav({ to: n.link as "/" });
  };
  const readAll = async () => {
    if (!user) return;
    await markAllRead(user.id);
    setItems((l) => l.map((n) => ({ ...n, read: true })));
    qc.setQueryData(["notif-unread", user.id], 0);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <div className="relative" ref={box}>
      <button onClick={toggle} className="relative rounded-lg p-1.5 hover:bg-on-brand/10" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
        <Icon name="bell" size={20} />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-on-brand">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="fixed inset-x-2 top-14 z-50 rounded-xl border border-border bg-card text-foreground shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between border-b border-border px-3 py-2"><b className="text-sm">Notifications</b><button className="text-xs text-forest underline" onClick={readAll}>Mark all read</button></div>
          <div className="max-h-80 overflow-y-auto">
            {!items.length && <p className="p-4 text-center text-xs text-muted-foreground">No notifications yet.</p>}
            {items.map((n) => (
              <button key={n.id} onClick={() => go(n)} className={cn("flex w-full items-start gap-2 border-b border-border px-3 py-2 text-left last:border-0 hover:bg-muted", !n.read && "bg-success-soft/60")}>
                <Icon name={TYPE_ICON[n.type] || "bell"} circle size={28} />
                <span className="min-w-0 flex-1"><b className="block text-xs">{n.title}</b><span className="block text-xs text-muted-foreground">{n.message}</span><span className="text-[10px] text-muted-foreground">{ago(n.createdAt)}</span></span>
                {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-destructive" />}
              </button>
            ))}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-border px-3 py-2 text-center text-xs text-forest underline">View all history</Link>
        </div>
      )}
    </div>
  );
}
