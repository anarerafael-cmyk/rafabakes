import { getCurrentDrop, getLastDrop, productsSeenBefore } from "@/lib/drops";
import { getPublicReviews } from "@/lib/reviews";
import { getActivePoll } from "@/lib/polls";
import Vote from "./Vote";
import { SITE } from "@/lib/site";
import Reviews from "./Reviews";
import Shop from "./Shop";
import { LastMenu, RestingHero, SneakPeek, UpcomingHero } from "./Between";
import { Peaks, Ribbon, Ridge } from "./ui";
import { SuggestBox, TextSignup } from "./Community";
import Link from "next/link";

export const dynamic = "force-dynamic"; // always show live stock

export default async function Home({ searchParams }: { searchParams: Promise<{ review?: string }> }) {
  const [result, rv, sp, poll] = await Promise.all([getCurrentDrop(), getPublicReviews(), searchParams, getActivePoll()]);
  // A running vote replaces the plain idea box (it still has a "suggest your own" link).
  const vote = poll ? <Vote poll={poll} /> : <SuggestBox />;
  const orderToken = /^[0-9a-f-]{36}$/i.test(sp.review ?? "") ? sp.review : undefined;
  const reviews = <Reviews reviews={rv.reviews} average={rv.average} total={rv.total} orderToken={orderToken} />;

  if (result.state !== "open") {
    const [last, seen] = await Promise.all([
      getLastDrop(),
      result.state === "upcoming" ? productsSeenBefore(result.drop.opensAt) : Promise.resolve(new Set<string>()),
    ]);
    return (
      <main className="page">
        <header className="topbar">
          <img className="logo" src="/logo.png" alt="rafa sourdough & cookies" />
          <a className="pill-link" href="#reviews">Reviews</a>
        </header>
        {result.state === "upcoming" ? <UpcomingHero drop={result.drop} last={last} /> : <RestingHero />}
        <TextSignup
          highlight={result.state !== "upcoming"}
          title={result.state === "upcoming" ? "get a text the second it opens" : "be first for the next drop"}
          sub={result.state === "upcoming" ? "Be first in line when orders open." : "Get one text the moment orders open."}
        />
        {result.state === "upcoming" && <SneakPeek drop={result.drop} seenBefore={seen} />}
        {result.state === "none" && last && <LastMenu last={last} />}
        <Ribbon words={SITE.ribbon} />
        <div style={{ marginTop: 18 }}>
          <Ridge />
          <section className="dark about">
            {SITE.aboutPhoto && <img className="about-photo" src={SITE.aboutPhoto} alt="Rafael" />}
            <div>
              <h2>hi, i&apos;m <span>rafael</span></h2>
              <p>{SITE.aboutText}</p>
            </div>
          </section>
        </div>
        {vote}
        {reviews}
        <p className="made-in"><Peaks />baked with love in colorado</p>
        <p className="fineprint"><Link href="/terms">Terms</Link> &amp; <Link href="/privacy">Privacy Policy</Link></p>
      </main>
    );
  }

  return (
    <Shop
      drop={result.drop}
      preview={result.preview}
      venmo={process.env.NEXT_PUBLIC_VENMO_HANDLE || ""}
      zelle={process.env.NEXT_PUBLIC_ZELLE_CONTACT || ""}
      cardEnabled={Boolean(process.env.STRIPE_SECRET_KEY)}
      reviews={reviews}
      vote={vote}
    />
  );
}
