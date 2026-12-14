import { LastDrop } from "@/lib/drops";
import { Drop, formatDropTime, money } from "@/lib/types";
import Countdown from "./Countdown";

const CookieIcon = () => (
  <svg aria-hidden="true" width="44" height="44" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="32" cy="32" r="24" /><circle cx="24" cy="26" r="3" fill="currentColor" /><circle cx="38" cy="22" r="2.5" fill="currentColor" /><circle cx="40" cy="38" r="3" fill="currentColor" /><circle cx="26" cy="41" r="2.5" fill="currentColor" /></svg>
);

function soldOutIn(hours: number) {
  if (hours < 1) return "under 1 hr";
  if (hours < 36) return `${Math.round(hours)} hrs`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** Corner sticker: claims "sold out" only when the last drop truly sold out. */
function HeroSticker({ last }: { last: LastDrop | null }) {
  if (last?.allSoldOut && last.soldOutAfterHours !== null) {
    return (
      <span className="hero-sticker sticker" style={{ background: "var(--caramel)", color: "#fff" }}>
        <span className="m-small">last drop<br />sold out in</span>
        <b className="m-big" style={{ fontSize: 20 }}>{soldOutIn(last.soldOutAfterHours)}</b>
      </span>
    );
  }
  return (
    <span className="hero-sticker sticker" style={{ background: "var(--sky)" }}>
      <b className="m-big" style={{ fontSize: 18, lineHeight: 1.05 }}>fresh<br />every<br />week!</b>
    </span>
  );
}

/** Next drop is scheduled: countdown to opening. */
export function UpcomingHero({ drop, last }: { drop: Drop; last: LastDrop | null }) {
  return (
    <section className="hero" style={{ overflow: "visible", position: "relative", padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <HeroSticker last={last} />
      <span className="chip" style={{ alignSelf: "flex-start", textTransform: "uppercase", letterSpacing: 0.4, fontSize: 11 }}><span className="dot" />next drop</span>
      <h1 style={{ marginRight: 84 }}>orders open in</h1>
      <Countdown to={drop.opensAt} />
      <p style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>{formatDropTime(drop.opensAt)} · pickup {drop.pickupLabel}</p>
    </section>
  );
}

/** Swipeable preview of the next drop's menu. */
export function SneakPeek({ drop, seenBefore }: { drop: Drop; seenBefore: Set<string> }) {
  if (!drop.items.length) return null;
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="section-head">
        <h2 className="section-title">sneak peek</h2>
        {drop.items.length > 2 && <span className="allergens" style={{ fontSize: 13 }}>swipe →</span>}
      </div>
      <div className="peek">
        {drop.items.map((i) => {
          const back = i.productId ? seenBefore.has(i.productId) : false;
          return (
            <article key={i.dropItemId} className="card peek-card">
              {i.imageUrl
                ? <img src={i.imageUrl} alt={i.name} className="peek-photo" />
                : <div className="peek-photo item-photo placeholder" aria-hidden="true"><CookieIcon /></div>}
              <span className="chip item-badge" style={{ background: back ? "var(--butter)" : "var(--sky)", fontSize: 11 }}>{back ? "back again" : "new!"}</span>
              <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
                <b className="display" style={{ fontSize: 17, lineHeight: 1.1 }}>{i.name}</b>
                <span className="allergens">{money(i.priceCents)}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** Nothing scheduled: the oven's resting. */
export function RestingHero() {
  return (
    <section className="hero" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
      <span className="chip" style={{ alignSelf: "flex-start", textTransform: "uppercase", letterSpacing: 0.4, fontSize: 11 }}><span className="dot" style={{ background: "var(--muted)" }} />between drops</span>
      <h1>the oven&apos;s resting</h1>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>The next drop is coming soon, and the text list hears about it first.</p>
    </section>
  );
}

/** Last drop's menu, stamped SOLD OUT only on bakes that really sold out. */
export function LastMenu({ last }: { last: LastDrop }) {
  const items = last.drop.items;
  if (!items.length) return null;
  const soldCount = items.filter((i) => i.left === 0).length;
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="section-head">
        <h2 className="section-title">last drop</h2>
        {soldCount > 0 && (
          <span style={{ fontSize: 13, fontWeight: 900, color: "var(--caramel)" }}>
            {soldCount === items.length ? "all sold out" : `${soldCount} of ${items.length} sold out`}
          </span>
        )}
      </div>
      <div className="last-grid">
        {items.map((i) => {
          const out = i.left === 0;
          return (
            <article key={i.dropItemId} className="card" style={{ position: "relative" }}>
              <div className={out ? "faded" : ""}>
                {i.imageUrl
                  ? <img src={i.imageUrl} alt={i.name} className="peek-photo" style={{ height: 110 }} />
                  : <div className="peek-photo item-photo placeholder" style={{ height: 110 }} aria-hidden="true"><CookieIcon /></div>}
              </div>
              {out && <span className="stamp small">SOLD OUT</span>}
              <div style={{ padding: "10px 12px 12px", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6 }}>
                <b className="display" style={{ fontSize: 16, lineHeight: 1.1 }}>{i.name}</b>
                <span className="allergens" style={{ fontSize: 13 }}>{money(i.priceCents)}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
