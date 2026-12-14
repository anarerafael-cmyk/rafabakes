import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { BackArrow } from "../ui";

export const metadata: Metadata = { title: "terms & privacy · rafa sourdough & cookies" };

const H = ({ children }: { children: React.ReactNode }) => <h2 style={{ fontSize: 22, marginTop: 8 }}>{children}</h2>;
const P = ({ children }: { children: React.ReactNode }) => <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--body)" }}>{children}</p>;

export default function TermsPage() {
  const contact = SITE.contactEmail
    ? <>email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a> or reply HELP to any text</>
    : <>reply HELP to any text from us</>;
  return (
    <main className="page" style={{ paddingBottom: 48 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 12, paddingTop: 4 }}>
        <Link href="/" className="back" aria-label="Back to the shop"><BackArrow /></Link>
        <h1 style={{ fontSize: 30 }}>terms &amp; privacy</h1>
      </header>
      <p className="allergens">Last updated December 14, 2026</p>

      <section className="card panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <H>who we are</H>
        <P>rafa sourdough &amp; cookies (&quot;rafa bakes&quot;) is a small home bakery in Colorado run by Rafael. We take preorders at rafabakes.com for local pickup.</P>

        <H>text messages</H>
        <P><b>What you&apos;ll get:</b> if you place an order, we text you an order confirmation and a pickup reminder with the pickup location. If you opt in to drop alerts, we also text you when a new drop opens, usually 1–2 messages a week.</P>
        <P><b>How you opt in:</b> by placing an order with your phone number, or by ticking the box to get drop alerts on our website. Agreeing to texts is never required to buy anything.</P>
        <P><b>Opting out:</b> reply <b>STOP</b> to any message to stop all texts. You&apos;ll get one message confirming you&apos;ve been removed. Reply <b>HELP</b> for help.</P>
        <P>Message and data rates may apply. Message frequency varies. Carriers are not liable for delayed or undelivered messages.</P>

        <H>privacy</H>
        <P><b>What we collect:</b> your name, phone number, what you order, your pickup time and how you paid, plus anything you choose to send us (reviews and bake ideas).</P>
        <P><b>How we use it:</b> to make and hand off your order, to send the texts described above, and to improve what we bake.</P>
        <P><b>Sharing:</b> we never sell your information. No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Text messaging opt-in data and consent will not be shared with any third parties. We only use trusted service providers to run the site, such as website hosting, our order database, card payments (Stripe) and text delivery, and only so they can do that job.</P>
        <P><b>Payments:</b> card payments are handled by Stripe. Venmo and Zelle payments happen in those apps. We never see or store your card number.</P>
        <P><b>Your choices:</b> to see, change or delete your information, {contact}.</P>

        <H>orders</H>
        <P>Orders are held until the drop closes. Unpaid Venmo or Zelle orders may be released after that. Our food is made in a home kitchen that is not subject to state licensure or inspection and that may also process common food allergens.</P>
      </section>
    </main>
  );
}
