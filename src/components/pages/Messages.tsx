import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errMsg, getContacts, getThread, sendMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ChatContact } from "@/lib/types";
import { cn } from "@/lib/utils";
import Icon from "@/components/app/Icon";
import { Msg } from "@/components/app/ui";

const ROLE: Record<string, string> = { ADMIN: "Administrator", STAFF: "Business Center Staff", PROD_STAFF: "CAFPI Production", MSME: "MSME Partner" };
const time = (d: string) => { const x = new Date(d), today = new Date(); return x.toDateString() === today.toDateString() ? x.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : x.toLocaleDateString([], { month: "short", day: "numeric" }); };

// Internal chat for Admin, Staff, Production Staff and MSME partners (customers do not have access)
export default function Messages() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const contacts = useQuery({ queryKey: ["chat", "contacts"], queryFn: getContacts, refetchInterval: 10000 });
  const [q, setQ] = useState("");
  const [active, setActive] = useState<ChatContact | null>(null);
  const thread = useQuery({
    queryKey: ["chat", "thread", active?.id], queryFn: async () => { const t = await getThread(user!.id, active!.id); qc.invalidateQueries({ queryKey: ["msg-unread"] }); return t; },
    enabled: !!active && !!user, refetchInterval: 5000,
  });
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const messages = thread.data || [];
  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [messages.length, active?.id]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const content = text.trim();
    if (!content || !active || sending) return;
    setSending(true); setErr("");
    try { await sendMessage(active.id, content); setText(""); thread.refetch(); contacts.refetch(); } catch (x) { setErr(errMsg(x)); }
    setSending(false);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } };
  const shown = (contacts.data || []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) || (ROLE[c.role] || "").toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-3">
      <h1 className="flex items-center gap-3 text-xl font-semibold text-forest md:text-2xl"><Icon name="chat" circle size={36} />Messages</h1>
      <Msg text={contacts.error ? (contacts.error as Error).message : ""} error />
      <div className="grid h-[calc(100vh-11rem)] min-h-[26rem] overflow-hidden rounded-xl border border-border bg-card shadow-sm md:grid-cols-[18rem_1fr]">
        <div className={cn("min-h-0 flex-col border-r border-border", active ? "hidden md:flex" : "flex")}>
          <div className="border-b border-border p-2"><input className="input" placeholder="Search contacts..." aria-label="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {contacts.data && !shown.length && <p className="p-4 text-sm text-muted-foreground">No contacts found.</p>}
            {shown.map((c) => (
              <button key={c.id} onClick={() => setActive(c)} className={cn("flex w-full items-center gap-3 border-b border-border px-3 py-2.5 text-left transition hover:bg-muted", active?.id === c.id && "bg-success-soft")}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-semibold text-on-brand">{c.name[0]?.toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2"><b className="truncate text-sm">{c.name}</b>{c.lastAt && <span className="shrink-0 text-[11px] text-muted-foreground">{time(c.lastAt)}</span>}</span>
                  <span className="block truncate text-xs text-muted-foreground">{c.lastMessage || ROLE[c.role]}</span>
                </span>
                {c.unread > 0 && <span className="min-w-5 rounded-full bg-destructive px-1.5 text-center text-[11px] font-semibold leading-5 text-on-brand">{c.unread}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className={cn("min-h-0 flex-col", active ? "flex" : "hidden md:flex")}>
          {!active ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground"><Icon name="chat" circle size={48} /><p className="text-sm">Select a contact to start chatting.</p></div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border px-3 py-2.5">
                <button className="rounded p-1 hover:bg-secondary md:hidden" onClick={() => setActive(null)} aria-label="Back to contacts"><Icon name="back" size={20} /></button>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-sm font-semibold text-on-brand">{active.name[0]?.toUpperCase()}</span>
                <span><b className="block text-sm">{active.name}</b><span className="text-xs text-muted-foreground">{ROLE[active.role]}</span></span>
              </div>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted p-3">
                {thread.data && !messages.length && <p className="py-8 text-center text-sm text-muted-foreground">No messages yet. Say hello!</p>}
                {messages.map((m) => {
                  const mine = m.senderId === user?.id;
                  return (
                    <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm", mine ? "rounded-br-sm bg-forest text-on-brand" : "rounded-bl-sm bg-card text-foreground")}>
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        <p className={cn("mt-1 text-right text-[10px]", mine ? "text-on-brand/70" : "text-muted-foreground")}>{time(m.createdAt)}{mine && (m.isRead ? " · Seen" : "")}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottom} />
              </div>
              <form onSubmit={send} className="space-y-1 border-t border-border p-2">
                <Msg text={err} error />
                <div className="flex items-end gap-2">
                  <textarea className="input max-h-28 flex-1 resize-none" rows={1} maxLength={1000} placeholder="Type a message (Enter to send)" aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} />
                  <button className="btn-gold h-10 px-4" disabled={sending || !text.trim()} aria-label="Send message"><Icon name="chat" size={16} />Send</button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
