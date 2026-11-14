import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { errMsg, getActivity, getStats, getUsers, setUserRole } from "@/lib/api";
import { adminCreateUser, adminDeleteUser } from "@/lib/admin.functions";
import { useAuth } from "@/lib/auth";
import type { AppUser, Role } from "@/lib/types";
import { Page, Table, Stat, Msg, Tabs, Empty } from "@/components/app/ui";
import SalesDashboard from "@/components/app/SalesDashboard";

const ROLES: Role[] = ["ADMIN", "STAFF", "PROD_STAFF", "CUSTOMER", "MSME"];

// User management: view, create, change roles, delete
export function UsersPanel() {
  const { user: me } = useAuth();
  const { data: users = [], refetch } = useQuery({ queryKey: ["users"], queryFn: getUsers });
  const createUser = useServerFn(adminCreateUser);
  const deleteUser = useServerFn(adminDeleteUser);
  const [f, setF] = useState({ name: "", email: "", password: "", role: "STAFF" as Role });
  const [msg, setMsg] = useState({ text: "", error: false });
  const [busy, setBusy] = useState(false);
  const setRole = async (id: string, role: Role) => { try { await setUserRole(id, role); setMsg({ text: "Role updated", error: false }); } catch (x) { setMsg({ text: errMsg(x), error: true }); } refetch(); };
  const del = async (u: AppUser) => {
    if (!confirm(`Delete ${u.name}? Their orders and messages will also be removed.`)) return;
    try { await deleteUser({ data: { userId: u.id } }); setMsg({ text: "User deleted", error: false }); refetch(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await createUser({ data: f }); setF({ ...f, name: "", email: "", password: "" }); setMsg({ text: "User created", error: false }); refetch(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
    setBusy(false);
  };
  return (
    <div className="space-y-4">
      <form onSubmit={create} className="card grid gap-4 md:grid-cols-5">
        <input className="input" placeholder="Full name" aria-label="Full name" required maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <input className="input" type="email" placeholder="Email" aria-label="Email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" placeholder="Password (8+, letters and numbers)" aria-label="Password" required minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} aria-label="Role">{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
        <button className="btn-gold" disabled={busy}>{busy ? "Creating..." : "Create User"}</button>
        <div className="md:col-span-5"><Msg {...msg} /></div>
      </form>
      <Table head={["#", "Name", "Email", "Role", ""]}>
        {users.map((u, i) => (
          <tr key={u.id}>
            <td className="td">{i + 1}</td><td className="td">{u.name}</td><td className="td">{u.email}</td>
            <td className="td"><select className="input w-auto! py-1!" value={u.role} onChange={(e) => setRole(u.id, e.target.value as Role)} aria-label={`Role of ${u.name}`}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></td>
            <td className="td">{u.id !== me?.id && <button className="text-xs text-destructive" onClick={() => del(u)}>Delete</button>}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

// Activity history: who did what and when
export function ActivityPanel() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { data: rows, error } = useQuery({ queryKey: ["activity", term], queryFn: () => getActivity(term) });
  const label = (a: string) => a.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); setTerm(q); }} className="card flex gap-2">
        <input className="input" placeholder="Search by user, action, or details" aria-label="Search activity" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-green">Search</button>
        <button type="button" className="btn-ghost" onClick={() => { setQ(""); setTerm(""); }}>Reset</button>
      </form>
      <Msg text={error ? (error as Error).message : ""} error />
      {rows && !rows.length ? <Empty text="No activity found." /> : (
        <Table head={["When", "User", "Action", "Details"]}>
          {rows?.map((a) => (
            <tr key={a.id}>
              <td className="td whitespace-nowrap text-xs">{new Date(a.createdAt).toLocaleString()}</td>
              <td className="td"><span className="font-medium">{a.userName}</span><span className="block text-xs text-muted-foreground">{a.role.replace("_", " ")}</span></td>
              <td className="td"><span className="rounded bg-secondary px-2 py-0.5 text-xs font-medium">{label(a.action)}</span></td>
              <td className="td max-w-xs text-xs text-muted-foreground">{a.details}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function AdminDashboard() {
  const { data: s } = useQuery({ queryKey: ["stats"], queryFn: getStats });
  const [tab, setTab] = useState<"overview" | "users" | "activity">("overview");
  return (
    <Page icon="dashboard" title="Administrator Dashboard" subtitle="System overview, user management, and activity history."
      action={<Tabs value={tab} onChange={setTab} options={[["overview", "Overview"], ["users", "User Management"], ["activity", "Activity History"]]} />}>
      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            <Stat icon="people" label="Users" value={s?.users} to="/admin/users" /><Stat icon="box" label="Products" value={s?.products} to="/staff/products" />
            <Stat icon="clipboard" label="Orders" value={s?.orders} to="/staff/orders" /><Stat icon="qr" label="Batches" value={s?.batches} to="/prod/qr" />
            <Stat icon="leaf" label="Pre-orders" value={s?.preOrders} to="/prod/planner" /><Stat icon="mail" label="Open inquiries" value={s?.pendingInquiries} to="/staff/inquiries" />
            <Stat icon="alert" label="Pending orders" value={s?.pendingOrders} to="/staff/orders" search={{ status: "PENDING" }} /><Stat icon="report" label="Sales report" value="Open" to="/admin/reports" />
          </div>
          <SalesDashboard />
        </>
      )}
      {tab === "users" && <UsersPanel />}
      {tab === "activity" && <ActivityPanel />}
    </Page>
  );
}

export const ManageUsers = () => <Page icon="people" title="User Management" subtitle="Create staff accounts, change roles, or remove users."><UsersPanel /></Page>;
export const ActivityLog = () => <Page icon="activity" title="Activity History" subtitle="A record of important actions in the system."><ActivityPanel /></Page>;
