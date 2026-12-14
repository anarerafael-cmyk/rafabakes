import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { prettyPhone } from "@/lib/phone";
import { getDb } from "@/lib/server";
import AdminHeader from "../Header";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "text list, ideas & votes · rafa", robots: { index: false } };

type Sub = { id: string; phone: string; name: string | null; source: string; created_at: string };
type Idea = { id: string; name: string | null; kind: string; body: string; status: string; created_at: string };

async function requireDb() {
  if (!(await isAdmin())) throw new Error("Not signed in");
  const db = getDb();
  if (!db) throw new Error("Database not connected");
  return db;
}

async function removeSubscriber(form: FormData) {
  "use server";
  const db = await requireDb();
  await db.from("subscribers").update({ unsubscribed_at: new Date().toISOString() }).eq("id", String(form.get("id")));
  revalidatePath("/admin/fans");
}

async function setIdea(form: FormData) {
  "use server";
  const db = await requireDb();
  const id = String(form.get("id"));
  if (form.get("do") === "delete") await db.from("suggestions").delete().eq("id", id);
  else await db.from("suggestions").update({ status: form.get("do") === "new" ? "new" : "seen" }).eq("id", id);
  revalidatePath("/admin/fans");
  revalidatePath("/admin");
}

async function startPoll(form: FormData) {
  "use server";
  const db = await requireDb();
  const options = [1, 2, 3, 4].map((n) => String(form.get(`opt${n}`) ?? "").trim().slice(0, 40)).filter(Boolean);
  if (options.length < 2) return;
  const question = String(form.get("question") ?? "").trim().slice(0, 60) || "what should i bake next?";
  await db.from("polls").update({ active: false }).eq("active", true);
  await db.from("polls").insert({ question, options, active: true });
  revalidatePath("/admin/fans");
  revalidatePath("/");
}

async function endPoll(form: FormData) {
  "use server";
  const db = await requireDb();
  await db.from("polls").update({ active: false }).eq("id", String(form.get("id")));
  revalidatePath("/admin/fans");
  revalidatePath("/");
}

const KIND = { bake: "new bake", inclusion: "bread add-in", other: "other" } as Record<string, string>;
const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Denver" });

export default async function FansPage() {
  if (!(await isAdmin())) redirect("/admin");
  const db = getDb();
  if (!db) return <main className="page admin"><div className="error">The database isn&apos;t connected.</div></main>;

  const [{ data: subData, error: subErr }, { data: ideaData }] = await Promise.all([
    db.from("subscribers").select("id, phone, name, source, created_at").is("unsubscribed_at", null).order("created_at", { ascending: false }),
    db.from("suggestions").select("*").order("created_at", { ascending: false }).limit(200),
  ]);
  const { data: pollData, error: pollErr } = await db.from("polls").select("id, question, options, active, created_at").order("created_at", { ascending: false }).limit(1);
  const poll = (pollData?.[0] ?? null) as { id: string; question: string; options: string[]; active: boolean } | null;
  const pollCounts = poll ? poll.options.map(() => 0) : [];
  if (poll) {
    const { data: votes } = await db.from("poll_votes").select("option_index").eq("poll_id", poll.id);
    for (const v of votes ?? []) if (v.option_index < pollCounts.length) pollCounts[v.option_index]++;
  }
  const pollTotal = pollCounts.reduce((a, n) => a + n, 0);
  const subs = (subData ?? []) as Sub[];
  const ideas = (ideaData ?? []) as Idea[];
  const fresh = ideas.filter((i) => i.status === "new");
  const seen = ideas.filter((i) => i.status !== "new");

  return (
    <main className="page admin">
      <AdminHeader title="fans" back="/admin" />

      {subErr && <div className="error">Run 005-texts-and-ideas.sql in Supabase to switch this page on.</div>}

      <section className="card panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="line" style={{ alignItems: "baseline" }}>
          <h2 style={{ fontSize: 24 }}>text list</h2>
          <span className="display" style={{ fontSize: 22, color: "var(--caramel)" }}>{subs.length}</span>
        </div>
        <p className="allergens" style={{ margin: 0 }}>People who asked for a text when a drop opens. Once texting is connected, they&apos;ll get one automatically.</p>
        {subs.length > 0 && <a className="mini ghost" href="/admin/fans/export" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Download list (CSV)</a>}
        {subs.length === 0 && !subErr && <p style={{ margin: 0, fontSize: 14 }}>No sign-ups yet. Share your link!</p>}
        {subs.map((s) => (
          <div key={s.id} className="order" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 15 }}>{s.name || "no name"}</b>
              <div className="allergens"><a href={`sms:${s.phone}`}>{prettyPhone(s.phone)}</a> · {s.source === "checkout" ? "at checkout" : "signed up"} {when(s.created_at)}</div>
            </div>
            <form action={removeSubscriber}>
              <input type="hidden" name="id" value={s.id} />
              <button className="mini ghost" aria-label={`Remove ${s.name || prettyPhone(s.phone)} from the text list`}>Remove</button>
            </form>
          </div>
        ))}
      </section>

      <section className="card panel" style={{ background: "var(--sky)", display: "flex", flexDirection: "column", gap: 10 }}>
        <h2 style={{ fontSize: 24 }}>bake-next vote</h2>
        {pollErr && <div className="error">Run 006-votes.sql in Supabase to switch on voting.</div>}
        {poll && (
          <div className="card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="line" style={{ alignItems: "baseline" }}>
              <b style={{ fontSize: 15 }}>{poll.active ? "running now" : "last vote"}</b>
              <span className="allergens">{pollTotal} {pollTotal === 1 ? "vote" : "votes"}</span>
            </div>
            {poll.options.map((o, i) => {
              const pct = pollTotal ? Math.round((pollCounts[i] / pollTotal) * 100) : 0;
              return (
                <div key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div className="line" style={{ fontSize: 14 }}><span>{o}</span><b>{pollCounts[i]} · {pct}%</b></div>
                  <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
            {poll.active && (
              <form action={endPoll}><input type="hidden" name="id" value={poll.id} /><button className="mini ghost">End this vote</button></form>
            )}
          </div>
        )}
        {!pollErr && (
          <details open={!poll?.active}>
            <summary className="summary-link">{poll?.active ? "Start a new vote instead" : "Start a vote"}</summary>
            <form action={startPoll} style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
              <div className="field"><label htmlFor="pq">Question</label><input id="pq" name="question" className="input" defaultValue="what should i bake next?" /></div>
              {[1, 2, 3, 4].map((n) => (
                <div className="field" key={n}>
                  <label htmlFor={`opt${n}`}>Option {n}{n > 2 ? " (optional)" : ""}</label>
                  <input id={`opt${n}`} name={`opt${n}`} className="input" maxLength={40} required={n <= 2}
                         defaultValue={fresh[n - 1]?.body.slice(0, 40) ?? ""} />
                </div>
              ))}
              <p className="allergens" style={{ margin: 0 }}>Filled in from your newest ideas. Change anything. Starting a vote ends the current one.</p>
              <button className="cta" style={{ fontSize: 18, minHeight: 54 }}>Start vote</button>
            </form>
          </details>
        )}
      </section>

      <section className="card panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="line" style={{ alignItems: "baseline" }}>
          <h2 style={{ fontSize: 24 }}>bake ideas</h2>
          <span className="allergens">{fresh.length} new</span>
        </div>
        {ideas.length === 0 && <p style={{ margin: 0, fontSize: 14 }}>No suggestions yet.</p>}
        {[...fresh, ...seen].map((i) => (
          <article key={i.id} className="order" style={{ background: i.status === "new" ? "#fff" : "var(--paper)", opacity: i.status === "new" ? 1 : 0.8 }}>
            <div className="line" style={{ alignItems: "center" }}>
              <span className="chip" style={{ background: i.kind === "inclusion" ? "var(--butter)" : "var(--sky)", fontSize: 11 }}>{KIND[i.kind] ?? i.kind}</span>
              <span className="allergens">{i.name ? `${i.name} · ` : ""}{when(i.created_at)}</span>
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45, whiteSpace: "pre-line" }}>{i.body}</p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <form action={setIdea}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="do" value="delete" /><button className="mini danger">Delete</button></form>
              <form action={setIdea}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="do" value={i.status === "new" ? "seen" : "new"} />
                <button className={`mini ${i.status === "new" ? "" : "ghost"}`}>{i.status === "new" ? "Got it" : "Mark new"}</button></form>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
