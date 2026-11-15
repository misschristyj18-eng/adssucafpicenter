import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { fmtDate } from "@/lib/format";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addAnnouncement, deleteAnnouncement, errMsg, getSite, saveSite } from "@/lib/api";
import type { SiteSettings } from "@/lib/types";
import { Page, Msg, Table, Empty, DemoTag } from "@/components/app/ui";

// Staff manage the homepage: contact details, about text, and announcements
export default function SiteContent() {
  const qc = useQueryClient();
  const { data, refetch } = useQuery({ queryKey: ["site"], queryFn: getSite });
  const [f, setF] = useState<SiteSettings>({ address: "", phone: "", email: "", hours: "", about: "" });
  const [ann, setAnn] = useState({ title: "", body: "" });
  const [m1, setM1] = useState({ text: "", error: false });
  const [m2, setM2] = useState({ text: "", error: false });
  useEffect(() => { if (data) setF(data.settings); }, [data]);
  const list = data?.announcements || [];
  const reload = () => { refetch(); qc.invalidateQueries({ queryKey: ["site"] }); };
  const save = async (e: FormEvent) => { e.preventDefault(); try { await saveSite(f); setM1({ text: "Homepage details saved", error: false }); reload(); } catch (x) { setM1({ text: errMsg(x), error: true }); } };
  const post = async (e: FormEvent) => { e.preventDefault(); try { await addAnnouncement(ann.title, ann.body); setAnn({ title: "", body: "" }); setM2({ text: "Announcement posted", error: false }); reload(); } catch (x) { setM2({ text: errMsg(x), error: true }); } };
  const del = async (id: number) => { if (confirm("Delete this announcement?")) { try { await deleteAnnouncement(id); reload(); } catch (x) { setM2({ text: errMsg(x), error: true }); } } };
  const set = (k: keyof SiteSettings) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Page icon="edit" title="Site Content" subtitle="Edit what visitors see on the homepage and footer. Only add real information.">
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-3">
          <h3 className="text-sm font-semibold text-forest">Contact and about</h3>
          <input className="input" placeholder="Address" aria-label="Address" maxLength={200} value={f.address} onChange={set("address")} />
          <input className="input" placeholder="Phone number" aria-label="Phone number" maxLength={200} value={f.phone} onChange={set("phone")} />
          <input className="input" type="email" placeholder="Email address" aria-label="Email address" maxLength={200} value={f.email} onChange={set("email")} />
          <input className="input" placeholder="Opening hours" aria-label="Opening hours" maxLength={200} value={f.hours} onChange={set("hours")} />
          <textarea className="input" rows={4} placeholder="About the Business Center" aria-label="About the Business Center" maxLength={1000} value={f.about} onChange={set("about")} />
          <Msg {...m1} /><button className="btn-gold w-full">Save</button>
        </form>
        <form onSubmit={post} className="card space-y-3">
          <h3 className="text-sm font-semibold text-forest">New announcement</h3>
          <input className="input" placeholder="Title" aria-label="Announcement title" required maxLength={120} value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} />
          <textarea className="input" rows={4} placeholder="Details" aria-label="Announcement details" required maxLength={600} value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} />
          <Msg {...m2} /><button className="btn-green w-full">Post announcement</button>
        </form>
      </div>
      {!list.length ? <Empty text="No announcements yet." /> : (
        <Table head={["Title", "Date", ""]}>
          {list.map((a) => <tr key={a.id}><td className="td">{a.title} {a.isDemo && <DemoTag />}</td><td className="td whitespace-nowrap">{fmtDate(a.createdAt)}</td><td className="td"><button className="text-xs text-destructive" onClick={() => del(a.id)}>Delete</button></td></tr>)}
        </Table>
      )}
    </Page>
  );
}
