import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { lovable } from "@/integrations/lovable/index";
import { homePath, useAuth } from "@/lib/auth";
import { errMsg } from "@/lib/api";
import AuthShell from "@/components/app/AuthShell";
import Icon from "@/components/app/Icon";
import { Msg } from "@/components/app/ui";

export const DEMO_PASSWORD = "CafpiDemo2026";
const DEMO: [string, string, string][] = [
  ["Customer", "juan@student.adssu.edu.ph", "user"],
  ["MSME", "msme@example.com", "mail"],
  ["Research Assistant (Staff)", "staff@adssu.edu.ph", "box"],
  ["Manufacturing & Production Staff", "prod@adssu.edu.ph", "factory"],
  ["CAFPI Director (Admin)", "admin@adssu.edu.ph", "shield"],
];

const safeFrom = (from?: string) => (from && from.startsWith("/") && !from.startsWith("//") ? from : undefined);

export function GoogleButton({ label = "Continue with Google", onError }: { label?: string; onError: (m: string) => void }) {
  const go = async () => {
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error) onError(result.error.message || "Google sign-in failed");
  };
  return (
    <button type="button" onClick={go} className="btn w-full border border-[#747775] bg-[#FFFFFF] py-2.5 text-[#1F1F1F] hover:bg-[#F7F7F7]">
      <svg width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
      {label}
    </button>
  );
}

// Dedicated login page (the public landing page lives at "/")
export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const from = safeFrom((useSearch({ strict: false }) as { from?: string }).from);
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try { const u = await login(f.email, f.password); nav({ to: (u.role === "CUSTOMER" && from ? from : homePath(u.role)) as "/" }); }
    catch (x) { setErr(errMsg(x)); setBusy(false); }
  };

  return (
    <AuthShell title="Welcome" subtitle="Sign in to the ADSSU CAFPI Business Center">
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="email" placeholder="Email" required autoComplete="email" aria-label="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" placeholder="Password" required autoComplete="current-password" aria-label="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <Msg text={err} error />
        <button className="btn-gold w-full py-2.5" disabled={busy}>{busy ? "Signing in..." : "Sign In"}</button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <GoogleButton onError={setErr} />
        <p className="text-center text-sm text-muted-foreground">No account yet? <Link className="font-medium text-forest underline" to="/register" search={{ from }}>Register</Link></p>
      </form>
      <details className="mt-5 rounded-lg border border-border text-sm">
        <summary className="cursor-pointer select-none px-3 py-2 font-medium text-muted-foreground">Sample accounts (demo) – password: {DEMO_PASSWORD}</summary>
        <div className="space-y-1 border-t border-border p-2">
          {DEMO.map(([label, email, icon]) => (
            <button key={email} type="button" onClick={() => setF({ email, password: DEMO_PASSWORD })} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted">
              <Icon name={icon} circle size={28} /><span className="flex-1"><b className="text-sm">{label}</b><br /><span className="text-xs text-muted-foreground">{email}</span></span><span className="text-xs font-medium text-forest">Use</span>
            </button>
          ))}
        </div>
      </details>
    </AuthShell>
  );
}
