import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { errMsg, friendly } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Page, Msg } from "@/components/app/ui";
import { validPassword } from "./Register";

// Every role: edit contact details and change password
export default function Profile() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || "");
  useEffect(() => { if (user) { setName(user.name); setPhone(user.phone); setAddress(user.address); } }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [m1, setM1] = useState({ text: "", error: false });
  const [m2, setM2] = useState({ text: "", error: false });
  if (!user) return null;

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const p = phone.trim();
    if (p && !/^[0-9+()\- ]{7,20}$/.test(p)) return setM1({ text: "Enter a valid phone number (digits, +, -, spaces)", error: true });
    const { error } = await supabase.from("profiles").update({ name: name.trim(), phone: p || null, address: address.trim().slice(0, 200) || null }).eq("id", user.id);
    if (error) return setM1({ text: friendly(error), error: true });
    await refresh();
    setM1({ text: "Profile updated", error: false });
  };
  const savePw = async (e: FormEvent) => {
    e.preventDefault();
    if (!validPassword(pw.newPassword)) return setM2({ text: "Password must be 8 or more characters with letters and numbers", error: true });
    try {
      // Confirm the current password first, then set the new one
      const check = await supabase.auth.signInWithPassword({ email: user.email, password: pw.currentPassword });
      if (check.error) throw new Error("Current password is incorrect");
      const { error } = await supabase.auth.updateUser({ password: pw.newPassword, current_password: pw.currentPassword });
      if (error) throw new Error(error.message);
      setPw({ currentPassword: "", newPassword: "" });
      setM2({ text: "Password changed", error: false });
    } catch (x) { setM2({ text: errMsg(x), error: true }); }
  };
  return (
    <Page back icon="user" title="My Profile" subtitle={`${user.email} · ${user.role.replace("_", " ")}`}>
      <div className="grid gap-4 md:grid-cols-2">
        <form onSubmit={saveProfile} className="card space-y-3">
          <h3 className="text-sm font-semibold text-forest">Contact information</h3>
          <input className="input" required maxLength={100} placeholder="Full name" aria-label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input" type="tel" maxLength={20} placeholder="Contact number (optional)" aria-label="Contact number" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <input className="input" maxLength={200} placeholder="Address (optional)" aria-label="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
          <p className="text-xs text-muted-foreground">Email: {user.email} (cannot be changed here)</p>
          <Msg {...m1} /><button className="btn-gold w-full">Save</button>
        </form>
        <form onSubmit={savePw} className="card space-y-3">
          <h3 className="text-sm font-semibold text-forest">Change password</h3>
          <input className="input" type="password" placeholder="Current password" aria-label="Current password" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
          <input className="input" type="password" placeholder="New password (8+, letters and numbers)" aria-label="New password" required minLength={8} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          <Msg {...m2} /><button className="btn-green w-full">Update password</button>
        </form>
      </div>
    </Page>
  );
}
