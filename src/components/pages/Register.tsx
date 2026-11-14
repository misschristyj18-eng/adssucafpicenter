import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { homePath, useAuth } from "@/lib/auth";
import { errMsg } from "@/lib/api";
import AuthShell from "@/components/app/AuthShell";
import Icon from "@/components/app/Icon";
import { Msg } from "@/components/app/ui";
import { GoogleButton } from "./Login";

export const validPassword = (s: string) => s.length >= 8 && s.length <= 100 && /[A-Za-z]/.test(s) && /\d/.test(s);

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const fromRaw = (useSearch({ strict: false }) as { from?: string }).from;
  const from = fromRaw && fromRaw.startsWith("/") && !fromRaw.startsWith("//") ? fromRaw : undefined;
  const [f, setF] = useState({ name: "", email: "", password: "", role: "CUSTOMER" as "CUSTOMER" | "MSME" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validPassword(f.password)) return setErr("Password must be 8 or more characters with letters and numbers");
    setErr(""); setBusy(true);
    try {
      const u = await register(f);
      if (!u) { setSent(f.email); setBusy(false); return; }
      nav({ to: (u.role === "CUSTOMER" && from ? from : homePath(u.role)) as "/" });
    } catch (x) { setErr(errMsg(x)); setBusy(false); }
  };
  if (sent) return (
    <AuthShell title="Check your email" subtitle="One more step to finish your account">
      <div className="space-y-3 text-center text-sm text-muted-foreground">
        <Icon name="mail" circle size={48} className="mx-auto" />
        <p>We sent a confirmation link to <b className="text-foreground">{sent}</b>. Open it to activate your account, then sign in.</p>
        <Link to="/login" className="btn-gold w-full">Go to Sign In</Link>
      </div>
    </AuthShell>
  );
  return (
    <AuthShell title="Create an account" subtitle="Order products or partner with CAFPI">
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder="Full name / Business name" required maxLength={100} aria-label="Full name or business name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" type="email" placeholder="Email" required autoComplete="email" aria-label="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" placeholder="Password (8+, letters and numbers)" required minLength={8} autoComplete="new-password" aria-label="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as "CUSTOMER" | "MSME" })} aria-label="Account type">
          <option value="CUSTOMER">Customer (student, faculty, food lover)</option>
          <option value="MSME">MSME / Entrepreneur / Farmer</option>
        </select>
        <Msg text={err} error />
        <button className="btn-gold w-full py-2.5" disabled={busy}>{busy ? "Creating account..." : "Register"}</button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <GoogleButton onError={setErr} />
        <p className="text-center text-xs text-muted-foreground">Google sign-up creates a Customer account.</p>
        <p className="text-center text-sm text-muted-foreground">Already registered? <Link className="font-medium text-forest underline" to="/login" search={{ from }}>Sign in</Link></p>
      </form>
    </AuthShell>
  );
}
