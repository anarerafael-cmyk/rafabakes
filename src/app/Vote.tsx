"use client";

import { useEffect, useState } from "react";
import { SuggestBox } from "./Community";

type Poll = { id: string; question: string; options: string[]; counts: number[]; myVote: number | null };

const CONFETTI = ["var(--butter)", "var(--caramel)", "var(--sky)", "#fff"];

/** Counts a number up from 0 when the results appear. */
function useCountUp(target: number, run: boolean) {
  const [n, setN] = useState(run ? target : 0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);
  return n;
}

function Pct({ value, show }: { value: number; show: boolean }) {
  const n = useCountUp(value, show);
  return <span className="ballot-pct">{n}%</span>;
}

export default function Vote({ poll }: { poll: Poll }) {
  const [counts, setCounts] = useState(poll.counts);
  const [mine, setMine] = useState<number | null>(poll.myVote);
  const [justVoted, setJustVoted] = useState(false);
  const [error, setError] = useState("");
  const [suggest, setSuggest] = useState(false);
  const total = counts.reduce((a, n) => a + n, 0);
  const voted = mine !== null;
  const top = Math.max(...counts);
  const tied = counts.filter((n) => n === top).length > 1;

  async function pick(i: number) {
    if (voted) return;
    setMine(i);
    setJustVoted(true);
    setCounts((c) => c.map((n, k) => (k === i ? n + 1 : n)));
    setError("");
    try {
      const res = await fetch("/api/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pollId: poll.id, option: i }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Something went wrong.");
    } catch (err) {
      setMine(null);
      setJustVoted(false);
      setCounts(poll.counts);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  const shareBody = `Help me pick what Rafa Bakes bakes next! Vote here: https://rafabakes.com/#vote`;

  return (
    <section id="vote" className="card panel" style={{ background: "var(--sky)", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span className="eyebrow" style={{ color: "var(--ink)" }}>community vote</span>
        <span className="ballot-count">{total} {total === 1 ? "vote" : "votes"}</span>
      </div>
      <h2 style={{ fontSize: 27, lineHeight: 1.05 }}>{poll.question}</h2>
      <p style={{ margin: 0, fontSize: 14, fontWeight: 800 }} aria-live="polite">
        {voted ? "You're in! The winner joins an upcoming drop." : "Tap your favorite. The winner joins an upcoming drop!"}
      </p>

      <div className={`ballot${voted ? " done" : ""}`}>
        {poll.options.map((label, i) => {
          const pct = total ? Math.round((counts[i] / total) * 100) : 0;
          const isMine = mine === i;
          const leading = voted && counts[i] === top && top > 0;
          return (
            <button key={i} type="button" className={`ballot-opt${isMine ? " mine" : ""}`} style={{ ["--i" as string]: i }}
                    onClick={() => pick(i)} aria-pressed={isMine} disabled={voted}
                    aria-label={voted ? `${label}, ${pct} percent${isMine ? ", your pick" : ""}` : `Vote for ${label}`}>
              <span className="ballot-fill" style={{ width: voted ? `${pct}%` : 0 }} />
              <span className="ballot-num">{String.fromCharCode(65 + i)}</span>
              <span className="ballot-label">
                {label}
                {leading && <span className="ballot-tag">{tied ? "tied" : "leading"}</span>}
              </span>
              {voted ? <Pct value={pct} show={voted} /> : <span className="ballot-go">vote</span>}
              {isMine && <span className="ballot-stamp" aria-hidden="true">my pick!</span>}
              {isMine && justVoted && (
                <span className="confetti" aria-hidden="true">
                  {Array.from({ length: 14 }, (_, k) => (
                    <i key={k} style={{ ["--a" as string]: `${(k / 14) * 360}deg`, ["--d" as string]: `${54 + (k % 3) * 16}px`, background: CONFETTI[k % 4], borderRadius: k % 2 ? 2 : 99 }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && <div className="error" role="alert">{error}</div>}

      {voted && (
        <a className="ballot-share" href={`sms:?&body=${encodeURIComponent(shareBody)}`}>
          Rally your pick: text a friend to vote →
        </a>
      )}
      {suggest
        ? <div style={{ borderTop: "2px dashed var(--ink)", paddingTop: 12 }}><SuggestBox embedded /></div>
        : <button type="button" className="link-btn" onClick={() => setSuggest(true)}>Have another idea? Suggest your own →</button>}
    </section>
  );
}
