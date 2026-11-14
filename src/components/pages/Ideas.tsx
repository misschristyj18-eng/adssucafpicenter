import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { addIdea, errMsg, getIdeas, getMyVotes, setIdeaStatus, toggleVote } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import Icon from "@/components/app/Icon";
import { Page, Msg, Empty } from "@/components/app/ui";

const STATUS = ["OPEN", "UNDER_REVIEW", "TEST_BATCH"];
const label = (s: string) => ({ OPEN: "Open", UNDER_REVIEW: "Under review", TEST_BATCH: "Test batch planned" } as Record<string, string>)[s] || s;

// Idea Wall with Voting
export default function Ideas() {
  const { user } = useAuth();
  const ideas = useQuery({ queryKey: ["ideas"], queryFn: getIdeas });
  const votes = useQuery({ queryKey: ["ideas", "my-votes", user?.id], queryFn: () => getMyVotes(user!.id), enabled: !!user });
  const voted = votes.data || [];
  const [f, setF] = useState({ title: "", description: "" });
  const [msg, setMsg] = useState({ text: "", error: false });
  const canPost = !!user && ["CUSTOMER", "MSME"].includes(user.role);
  const canManage = !!user && ["STAFF", "ADMIN"].includes(user.role);
  const load = () => { ideas.refetch(); votes.refetch(); };

  const vote = async (id: number) => { try { await toggleVote(id); load(); } catch (x) { setMsg({ text: errMsg(x), error: true }); } };
  const post = async (e: FormEvent) => {
    e.preventDefault();
    try { await addIdea(f.title, f.description); setF({ title: "", description: "" }); setMsg({ text: "Idea posted!", error: false }); load(); } catch (x) { setMsg({ text: errMsg(x), error: true }); }
  };
  const setStatus = async (id: number, status: string) => { try { await setIdeaStatus(id, status); load(); } catch (x) { setMsg({ text: errMsg(x), error: true }); } };

  return (
    <Page back icon="bulb" title="Idea Wall" subtitle="Suggest a new CAFPI product and vote for your favorites. Top ideas may become test batches.">
      {canPost ? (
        <form onSubmit={post} className="card grid gap-4 md:grid-cols-3">
          <input className="input" placeholder="Product idea title" required maxLength={100} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <input className="input" placeholder="Short description (local ingredient, flavor...)" maxLength={500} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <button className="btn-gold">Post Idea</button>
          <div className="md:col-span-3"><Msg {...msg} /></div>
        </form>
      ) : !user ? <p className="card text-xs text-muted-foreground"><Link className="text-forest underline" to="/login">Login</Link> as a customer or MSME to post ideas and vote.</p> : <Msg {...msg} />}
      {ideas.data && !ideas.data.length ? <Empty text="No ideas yet. Be the first!" /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {ideas.data?.map((i) => (
            <div key={i.id} className="card flex items-start gap-3">
              <button disabled={!user} onClick={() => vote(i.id)} title={user ? "Vote" : "Login to vote"} aria-pressed={voted.includes(i.id)} aria-label={`Vote for ${i.title}`}
                className={cn("flex w-14 shrink-0 flex-col items-center rounded-lg border py-2 text-xs disabled:opacity-60", voted.includes(i.id) ? "border-forest bg-forest text-on-brand" : "border-border bg-card text-foreground")}>
                <Icon name="heart" size={18} /><b className="text-sm">{i.votes}</b>
              </button>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-forest">{i.title}</h3>
                <p className="text-xs text-muted-foreground">{i.description}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">by {i.authorName}</p>
                {canManage ? (
                  <select className="input mt-2 w-auto! py-1! text-xs" value={i.status} onChange={(e) => setStatus(i.id, e.target.value)} aria-label="Idea status">{STATUS.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
                ) : <span className="mt-2 inline-block rounded-full bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">{label(i.status)}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}
