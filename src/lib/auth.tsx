import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Profile, Role } from "./types";

interface AuthValue {
  user: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Profile>;
  register: (f: { name: string; email: string; password: string; role: "CUSTOMER" | "MSME" }) => Promise<Profile | null>;
  logout: () => Promise<void>;
  refresh: () => Promise<Profile | null>;
}
const Ctx = createContext<AuthValue | null>(null);
export const useAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
};

async function loadProfile(userId: string): Promise<Profile | null> {
  const [{ data: p }, { data: role }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.rpc("my_role"),
  ]);
  if (!p) return null;
  return { id: p.id, name: p.name, email: p.email, phone: p.phone || "", address: p.address || "", role: (role as Role) || "CUSTOMER" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    const p = data.user ? await loadProfile(data.user.id) : null;
    setUser(p);
    return p;
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) { setUser(null); setLoading(false); return; }
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
        // Defer database calls out of the auth callback
        setTimeout(() => { loadProfile(session.user.id).then((p) => { setUser(p); setLoading(false); }); }, 0);
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) { setUser(null); setLoading(false); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "Wrong email or password" : error.message);
    const p = await loadProfile(data.user.id);
    if (!p) throw new Error("Account no longer exists");
    setUser(p);
    void supabase.rpc("log_login");
    return p;
  };

  const register: AuthValue["register"] = async (f) => {
    const { data, error } = await supabase.auth.signUp({
      email: f.email.trim().toLowerCase(),
      password: f.password,
      options: { emailRedirectTo: window.location.origin, data: { name: f.name.trim(), role: f.role } },
    });
    if (error) throw new Error(error.message);
    if (!data.session || !data.user) return null; // must confirm email first
    const p = await loadProfile(data.user.id);
    setUser(p);
    return p;
  };

  // Logout: end the session, remove the saved sign-in token from this browser, forget cached data
  const logout = async () => {
    const { error } = await supabase.auth.signOut().catch((e) => ({ error: e }));
    if (error) await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("sb-") && k.endsWith("-auth-token")).forEach((k) => localStorage.removeItem(k));
    } catch { /* storage blocked */ }
    setUser(null);
    queryClient.clear();
  };

  return <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}

// Landing page after login and for logo/"home" links. Customers land on the Shop like a normal store; staff roles land on their dashboards.
export const homePath = (role?: Role | null) =>
  (({ CUSTOMER: "/shop", STAFF: "/staff", PROD_STAFF: "/prod", MSME: "/msme", ADMIN: "/admin" }) as Record<string, string>)[role || ""] || "/";

// The role's own dashboard page (customers still reach theirs from the menu).
export const dashPath = (role?: Role | null) => (role === "CUSTOMER" ? "/customer" : homePath(role));
export const useHome = () => {
  const { user } = useAuth();
  return user ? homePath(user.role) : "/";
};
