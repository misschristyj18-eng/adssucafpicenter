import { useEffect, useState } from "react";
import { fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";

// Live ticking countdown. Gold when near expiry, red when very near or expired.
export default function FreshnessCountdown({ expDate, mfgDate, warnDays = 3 }: { expDate: string; mfgDate?: string; warnDays?: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const exp = new Date(expDate).getTime();
  const current = now ?? exp - 1;
  const secs = Math.floor((exp - current) / 1000);
  const expired = secs <= 0;
  const d = Math.floor(secs / 86400), h = Math.floor((secs % 86400) / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const status = expired || secs < 86400 ? "red" : d < warnDays ? "gold" : "green";
  const tone = { red: "bg-danger-soft text-danger border-danger/25", gold: "bg-warning-soft text-warning border-gold/50", green: "bg-success-soft text-success border-success/20" }[status];
  const bar = { red: "bg-destructive", gold: "bg-gold", green: "bg-forest" }[status];
  let pct = 100;
  if (mfgDate) {
    const total = exp - new Date(mfgDate).getTime();
    pct = expired ? 0 : Math.max(0, Math.min(100, ((exp - current) / total) * 100));
  }
  return (
    <div className={cn("w-full max-w-full overflow-hidden rounded-lg border p-3", tone)}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{expired ? "Expired" : status === "green" ? "Fresh" : "Near expiry"}</span>
        <span>Best before {fmtDate(expDate)}</span>
      </div>
      <p className="mt-1 break-words text-lg font-semibold tabular-nums">{now === null ? "--d --:--:--" : expired ? "00d 00:00:00" : `${pad(d)}d ${pad(h)}:${pad(m)}:${pad(s)}`}</p>
      <div className="mt-2 h-1.5 w-full rounded-full bg-foreground/10"><div className={cn("h-1.5 rounded-full", bar)} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}
