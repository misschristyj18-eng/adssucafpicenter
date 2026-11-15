import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getNotifications, markAllRead, markRead } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ago } from "@/lib/format";
import type { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "@/components/app/Icon";
import { TYPE_ICON } from "@/components/app/NotificationBell";
import { Page, Tabs, Empty, Loading } from "@/components/app/ui";

export default function Notifications() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data = { items: [], unread: 0 }, refetch, isLoading } = useQuery({ queryKey: ["notifications", user?.id], queryFn: () => getNotifications(user?.role), enabled: !!user });
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const nav = useNavigate();
  const sync = () => { refetch(); qc.invalidateQueries({ queryKey: ["notif-unread"] }); };
  const open = async (n: Notification) => { if (!n.read) await markRead(n.id); sync(); if (n.link) nav({ to: n.link as "/" }); };
  const readAll = async () => { if (user) { await markAllRead(user.id); sync(); } };
  const list = data.items.filter((n) => filter === "all" || !n.read);
  return (
    <Page back icon="bell" title="Notifications" subtitle={`${data.unread} unread`}
      action={<div className="flex items-center gap-2"><Tabs value={filter} onChange={setFilter} options={[["all", "All"], ["unread", "Unread"]]} /><button className="btn-ghost px-3 py-1.5 text-xs" onClick={readAll}>Mark all read</button></div>}>
      {isLoading ? <Loading text="Loading notifications..." /> : !list.length ? <Empty icon="bell" text={filter === "unread" ? "You are all caught up. No unread notifications." : "No notifications yet."} /> : (
        <div className="card divide-y divide-border p-0!">
          {list.map((n) => (
            <button key={n.id} onClick={() => open(n)} className={cn("flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-muted", !n.read && "bg-success-soft/60")}>
              <Icon name={TYPE_ICON[n.type] || "bell"} circle size={34} />
              <span className="min-w-0 flex-1"><b className="block text-sm">{n.title}</b><span className="block text-xs text-muted-foreground">{n.message}</span><span className="text-[11px] text-muted-foreground">{ago(n.createdAt)}</span></span>
              {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-destructive" />}
            </button>
          ))}
        </div>
      )}
    </Page>
  );
}
