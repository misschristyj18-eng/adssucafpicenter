import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ROLES = ["ADMIN", "STAFF", "PROD_STAFF", "CUSTOMER", "MSME"] as const;
type Role = (typeof ROLES)[number];

async function assertAdmin(context: { supabase: any; userId: string }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "ADMIN" });
  if (!isAdmin) throw new Error("Your role cannot do this action");
}

// Admin: create an account with any role (already confirmed, so it can sign in right away)
export const adminCreateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { name: string; email: string; password: string; role: Role }) => {
    const name = String(input?.name || "").trim();
    const email = String(input?.email || "").trim().toLowerCase();
    const password = String(input?.password || "");
    const role = input?.role;
    if (!name || name.length > 100) throw new Error("Name is required (up to 100 characters)");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new Error("Enter a valid email address");
    if (password.length < 8 || password.length > 100 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) throw new Error("Password must be 8 or more characters with letters and numbers");
    if (!ROLES.includes(role)) throw new Error("Role must be one of: " + ROLES.join(", "));
    return { name, email, password, role };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      user_metadata: { name: data.name, role: data.role === "MSME" ? "MSME" : "CUSTOMER" },
    });
    if (error || !created.user) throw new Error(error?.message?.includes("already") ? "Email already registered" : error?.message || "Could not create the user");
    await supabaseAdmin.from("user_roles").update({ role: data.role }).eq("user_id", created.user.id);
    const { data: me } = await supabaseAdmin.from("profiles").select("name").eq("id", context.userId).maybeSingle();
    await supabaseAdmin.from("activity").insert({ user_id: context.userId, user_name: me?.name || "", role: "ADMIN", action: "USER_CREATED", details: `${data.email} as ${data.role}` });
    return { id: created.user.id };
  });

// Admin: delete an account (their orders, messages and votes are removed too)
export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { userId: string }) => {
    const userId = String(input?.userId || "");
    if (!/^[0-9a-f-]{36}$/i.test(userId)) throw new Error("Invalid user");
    return { userId };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    if (data.userId === context.userId) throw new Error("You cannot delete your own account");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: target } = await supabaseAdmin.from("profiles").select("email").eq("id", data.userId).maybeSingle();
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    const { data: me } = await supabaseAdmin.from("profiles").select("name").eq("id", context.userId).maybeSingle();
    await supabaseAdmin.from("activity").insert({ user_id: context.userId, user_name: me?.name || "", role: "ADMIN", action: "USER_DELETED", details: target?.email || data.userId });
    return { ok: true };
  });
