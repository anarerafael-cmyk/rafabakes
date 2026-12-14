"use client";

import { useState } from "react";
import Link from "next/link";
import { TEXT_CONSENT } from "@/lib/phone";

function Honeypot({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}>
      <label htmlFor={id}>Website</label>
      <input id={id} tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
}

/** "Get a text when the next drop opens" card. */
export function TextSignup({ highlight = false, title = "never miss a drop", sub = "Get a text the moment a new drop opens." }: { highlight?: boolean; title?: string; sub?: string }) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await post("/api/subscribe", { phone, name, agree, website });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="texts" className="card panel" style={{ background: highlight ? "var(--butter)" : "#fff", display: "flex", flexDirection: "column", gap: 10 }}>
      {done ? (
        <div role="status" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <h2 style={{ fontSize: 24 }}>you&apos;re on the list!</h2>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>I&apos;ll text you as soon as the next drop opens.</p>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h2 style={{ fontSize: 24 }}>{title}</h2>
          <p style={{ margin: 0, fontSize: 14, color: "var(--body)" }}>{sub}</p>
          <div className="two-col">
            <div className="field">
              <label htmlFor="ts-phone">Phone</label>
              <input id="ts-phone" className="input" type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ts-name">First name (optional)</label>
              <input id="ts-name" className="input" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <label className="check" style={{ alignItems: "flex-start", fontSize: 12, fontWeight: 600, lineHeight: 1.45 }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} required style={{ marginTop: 2, flex: "none" }} />
            <span>{TEXT_CONSENT} <Link href="/terms">Terms &amp; privacy</Link>.</span>
          </label>
          <Honeypot id="ts-site" value={website} onChange={setWebsite} />
          {error && <div className="error" role="alert">{error}</div>}
          <button className="cta" style={{ fontSize: 18, minHeight: 54 }} disabled={busy}>{busy ? "Signing you up…" : "Text me when it drops"}</button>
        </form>
      )}
    </section>
  );
}

const KINDS = [
  { id: "bake", label: "a new bake" },
  { id: "inclusion", label: "a bread add-in" },
  { id: "other", label: "something else" },
] as const;

/** "What should I bake next?" card. */
export function SuggestBox({ embedded = false }: { embedded?: boolean }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("bake");
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await post("/api/suggest", { kind, body, name, website });
      setDone(true);
      setBody("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const placeholder = kind === "inclusion" ? "e.g. jalapeño cheddar, cinnamon raisin, olive & rosemary" : kind === "bake" ? "e.g. focaccia, bagels, snickerdoodles" : "Tell me anything!";

  return (
    <section id="ideas" className={embedded ? "" : "card panel"} style={{ background: embedded ? "transparent" : "var(--sky)", display: "flex", flexDirection: "column", gap: 10 }}>
      {done ? (
        <div role="status" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 style={{ fontSize: 24 }}>ooh, good one!</h2>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Thanks for the idea. I read every suggestion, and the favorites end up in future drops.</p>
          <button type="button" className="cta ghost" onClick={() => setDone(false)}>Suggest another</button>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {embedded
            ? <b style={{ fontSize: 15 }}>Suggest your own</b>
            : <><h2 style={{ fontSize: 24 }}>what should i bake next?</h2>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Got a craving? Suggest a new bake or a mix-in for the bread.</p></>}
          <div className="toggle" role="group" aria-label="What kind of idea" style={{ alignSelf: "flex-start", flexWrap: "wrap", background: "#fff" }}>
            {KINDS.map((k) => (
              <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} style={{ minHeight: 40 }}>{k.label}</button>
            ))}
          </div>
          <div className="field">
            <label htmlFor="sg-body">Your idea</label>
            <textarea id="sg-body" className="input textarea" rows={2} required maxLength={400} placeholder={placeholder} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="sg-name">First name (optional)</label>
            <input id="sg-name" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Honeypot id="sg-site" value={website} onChange={setWebsite} />
          {error && <div className="error" role="alert">{error}</div>}
          <button className="cta" style={{ fontSize: 18, minHeight: 54 }} disabled={busy}>{busy ? "Sending…" : "Send my idea"}</button>
        </form>
      )}
    </section>
  );
}
