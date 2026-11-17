import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ImageOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Icon from "./Icon";
import BackButton from "./BackButton";

export { peso } from "@/lib/format";

const colors: Record<string, string> = {
  PENDING: "bg-warning-soft text-warning", PROCESSING: "bg-info-soft text-info", READY: "bg-success-soft text-success",
  COMPLETED: "bg-secondary text-muted-foreground", REVIEWED: "bg-info-soft text-info", REPLIED: "bg-success-soft text-success",
  PRE_ORDER: "bg-special-soft text-special", REGULAR: "bg-secondary text-muted-foreground",
};
export const Badge = ({ value }: { value: string }) => (
  <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", colors[value] || "bg-secondary")}>{String(value).replace("_", " ")}</span>
);

export const Page = ({ title, subtitle, children, action, icon = "leaf", back }: { title: ReactNode; subtitle?: ReactNode; children?: ReactNode; action?: ReactNode; icon?: string; back?: boolean }) => (
  <div className="animate-fade-in min-w-0 space-y-5">
    {back && <BackButton className="-ml-3" />}
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="flex min-w-0 items-center gap-3">
        <Icon name={icon} circle size={36} className="shrink-0" />
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-forest md:text-2xl">{title}</h1>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
    {children}
  </div>
);

export const Table = ({ head, children }: { head: string[]; children: ReactNode }) => (
  <div className="w-full max-w-full overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
    <table className="w-full min-w-[34rem] divide-y divide-border">
      <thead className="bg-muted"><tr>{head.map((h, i) => <th key={h + i} className="th">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-border">{children}</tbody>
    </table>
  </div>
);

// Friendly empty state: icon, message, and an optional link to the next step
export const Empty = ({ text = "Nothing here yet.", icon = "leaf", action }: { text?: string; icon?: string; action?: { to: string; label: string } | undefined }) => (
  <div className="card flex flex-col items-center gap-3 py-8 text-center text-muted-foreground">
    <Icon name={icon} circle size={44} />
    <p className="max-w-sm text-sm">{text}</p>
    {action && <Link to={action.to as "/"} className="btn-gold px-4 py-2 text-sm">{action.label}</Link>}
  </div>
);

// Summary card. With `to` it becomes a clickable link. Text wraps instead of being cut off.
export const Stat = ({ label, value, icon = "chart", to, search }: { label: string; value?: ReactNode; icon?: string; to?: string; search?: Record<string, string> }) => {
  const body = (
    <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:gap-3">
      <Icon name={icon} circle size={32} className="md:h-10! md:w-10!" />
      <div className="min-w-0">
        <p className="text-sm leading-tight text-muted-foreground">{label}</p>
        <p className={cn("whitespace-nowrap font-semibold leading-snug text-forest", typeof value === "number" ? "text-xl" : "text-lg md:text-xl")}>{value ?? "-"}</p>
      </div>
    </div>
  );
  const cls = "card p-4! md:p-5! lift";
  return to ? (
    <Link to={to as "/"} search={search as never} className={cn(cls, "block cursor-pointer focus-visible:ring-2 focus-visible:ring-forest")}>{body}</Link>
  ) : <div className={cls}>{body}</div>;
};

// Product picture with a friendly fallback when the image file is missing
export function ProductImg({ src, alt, className = "" }: { src?: string | null; alt: string; className?: string }) {
  const [bad, setBad] = useState(false);
  return bad || !src ? (
    <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted text-muted-foreground", className)} role="img" aria-label={alt ? `${alt} (no image)` : "No image"}>
      <ImageOff size={28} strokeWidth={1.6} aria-hidden="true" /><span className="text-[11px] font-medium">No Image</span>
    </div>
  ) : (
    <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className={cn("bg-product object-contain p-2", className)} />
  );
}

export const Msg = ({ text, error }: { text?: string; error?: boolean }) =>
  text ? <p className={cn("rounded-lg px-3 py-2 text-xs", error ? "bg-danger-soft text-danger" : "bg-success-soft text-success")}>{text}</p> : null;

export const Stars = ({ value = 0, size = 14 }: { value?: number; size?: number }) => (
  <span className="inline-flex items-center gap-0.5 text-gold" aria-label={`${Math.round(value)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <svg key={n} width={size} height={size} viewBox="0 0 24 24" fill={n <= Math.round(value) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
    ))}
  </span>
);

// Clickable 1-5 star picker for reviews
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="rounded p-0.5 text-gold transition hover:scale-110">
          <svg width={28} height={28} viewBox="0 0 24 24" fill={n <= value ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
        </button>
      ))}
      <span className="ml-1 text-sm text-muted-foreground">{value} / 5</span>
    </div>
  );
}

export const StatusTag = ({ status }: { status: string }) => {
  const ready = status === "MARKET_READY";
  const label = ({ MARKET_READY: "Market-Ready", PILOT: "Pilot Batch", RESEARCH: "Under Research" } as Record<string, string>)[status] || "Market-Ready";
  return (
    <span className={cn("inline-block w-max whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium border", ready ? "bg-success-soft text-success border-success/20" : "bg-warning-soft text-warning border-warning/25")}>{label}</span>
  );
};

// One modal used everywhere: bottom sheet on phones, centered dialog on larger screens
export function Modal({ title, onClose, children, wide }: { title: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-overlay md:items-center md:p-4" onClick={onClose} role="dialog" aria-modal="true">
      <div className={cn("max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-card p-4 shadow-xl md:rounded-2xl", wide ? "max-w-3xl" : "max-w-lg")} onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <h2 className="text-lg font-semibold text-forest">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-secondary"><Icon name="close" size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="inline-flex rounded-lg bg-secondary p-1">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={cn("rounded-md px-3 py-1 text-xs font-medium transition", value === v ? "bg-card text-forest shadow-sm" : "text-muted-foreground hover:text-foreground")}>{label}</button>
      ))}
    </div>
  );
}

// Payment method + status, e.g. "GCash · Paid"
export const PayTag = ({ method, status }: { method: string; status: string }) => (
  <span className={cn("inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium", status === "Paid" ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>{method === "GCash" ? "GCash" : "Cash on Pickup"} · {status === "Paid" ? "Paid" : method === "GCash" ? "To confirm" : "Pending"}</span>
);

// Friendly notice strip shown at the top of a page
export const Banner = ({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" }) => (
  <div role="note" className={cn("flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium", tone === "warning" ? "border-warning/30 bg-warning-soft text-warning" : "border-success/20 bg-success-soft text-success")}>{children}</div>
);

export const DemoTag = () => <span className="rounded bg-warning-soft px-1.5 py-0.5 text-[10px] font-medium uppercase text-warning">Demo</span>;

// Shown while data is being fetched, so pages are never blank
export const Loading = ({ text = "Loading..." }: { text?: string }) => (
  <div className="flex min-h-[8rem] items-center justify-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
    <Loader2 className="animate-spin text-forest" size={22} aria-hidden="true" />{text}
  </div>
);
