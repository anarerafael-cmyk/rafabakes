"use client";

import { useEffect, useState } from "react";

/** Days / hrs / min / sec until `to`. Reloads the page when it hits zero so the shop opens. */
export default function Countdown({ to }: { to: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= target) { clearInterval(t); setTimeout(() => window.location.reload(), 1500); }
    }, 1000);
    return () => clearInterval(t);
  }, [target]);

  let s = Math.max(0, Math.floor((target - (now ?? target)) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const units = [
    { n: now === null ? "–" : String(d), label: d === 1 ? "day" : "days" },
    { n: now === null ? "–" : pad(h), label: "hrs" },
    { n: now === null ? "–" : pad(m), label: "min" },
    { n: now === null ? "–" : pad(s), label: "sec" },
  ];

  return (
    <div className="countdown" role="timer" aria-label={`Orders open in ${d} days, ${h} hours and ${m} minutes`}>
      {units.map((u) => (
        <div key={u.label}><b>{u.n}</b><span className="eyebrow">{u.label}</span></div>
      ))}
    </div>
  );
}
