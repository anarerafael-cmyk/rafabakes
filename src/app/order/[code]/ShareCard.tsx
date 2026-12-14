"use client";

import { useState } from "react";

const SITE = "https://rafabakes.com";
const MESSAGE = `You have to try rafa sourdough & cookies! Small-batch bread and cookies, order here: ${SITE}`;

export default function ShareCard() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(SITE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked: fall back to the phone's share sheet if there is one.
      if (navigator.share) navigator.share({ url: SITE, text: MESSAGE }).catch(() => {});
    }
  }

  return (
    <section className="share-card">
      <span className="share-heart sticker" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7.5-4.6-9.3-9.2C1.4 8.4 3.6 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 16.4 12 21 12 21z" /></svg>
      </span>
      <h2 style={{ fontSize: 24, lineHeight: 1, marginRight: 70 }}>thank you for supporting rafa bakes!</h2>
      <p style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Every order means so much. If you know someone who&apos;d love it too, send them this way.</p>
      {/* "sms:?&body=" opens a new text with the message filled in on both iPhone and Android. */}
      <a className="cta" href={`sms:?&body=${encodeURIComponent(MESSAGE)}`}>Text a friend</a>
      <button type="button" className="cta ghost" onClick={copy} aria-live="polite">{copied ? "Link copied!" : "Copy link"}</button>
    </section>
  );
}
