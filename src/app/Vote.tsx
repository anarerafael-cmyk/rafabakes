"use client";

import { useState } from "react";
import { SuggestBox } from "./Community";

type Poll = { id: string; question: string; options: string[]; counts: number[]; myVote: number | null };

export default function Vote({ poll }: { poll: Poll }) {
  const [counts, setCounts] = useState(poll.counts);
  const [mine, setMine] = useState<number | null>(poll.myVote);
  const [error, setError] = useState("");
  const [suggest, setSuggest] = useState(false);
  const total = counts.reduce((a, n) => a + n, 0);

  async function pick(i: number) {
    if (mine !== null) return;
    setMine(i);
    setCounts((c) => c.map((n, k) => (k === i ? n + 1 : n)));
    setError("");
    try {
      const res = await fetch("/api/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pollId: poll.id, option: i }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Something went wrong.");
    } catch (err) {
      setMine(null);
      setCounts(poll.counts);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <section id="vote" className="card panel" style={{ background: "var(--sky)", display: "flex", flexDirection: "column", gap: 10 }}>
      <span className="eyebrow" style={{ color: "var(--ink)" }}>community vote</span>
      <h2 style={{ fontSize: 25 }}>{poll.question}</h2>
      <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }} aria-live="polite">
        {mine === null ? "Tap to vote. The winner joins an upcoming drop." : "Thanks for voting! The winner joins an upcoming drop."}
      </p>
      {poll.options.map((label, i) => {
        const pct = total ? Math.round((counts[i] / total) * 100) : 0;
        const voted = mine !== null;
        return (
          <button key={i} className={`vote-opt${mine === i ? " mine" : ""}`} onClick={() => pick(i)} aria-pressed={mine === i} disabled={voted && mine !== i}>
            <span className="vote-fill" style={{ width: voted ? `${pct}%` : 0 }} />
            <span className="vote-row"><b>{label}</b>{voted && <span>{pct}%</span>}</span>
          </button>
        );
      })}
      {mine !== null && <span className="allergens" style={{ color: "var(--ink)" }}>{total} {total === 1 ? "vote" : "votes"} so far</span>}
      {error && <div className="error" role="alert">{error}</div>}
      {suggest
        ? <div style={{ borderTop: "2px dashed var(--ink)", paddingTop: 12 }}><SuggestBox embedded /></div>
        : <button type="button" className="link-btn" onClick={() => setSuggest(true)}>Have another idea? Suggest your own →</button>}
    </section>
  );
}
