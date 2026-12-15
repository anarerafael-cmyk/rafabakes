import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { H, LegalPage, P } from "../legal";

export const metadata: Metadata = { title: "Terms & Conditions · rafa sourdough & cookies" };

export default function TermsPage() {
  const email = SITE.contactEmail;
  return (
    <LegalPage title="Terms & Conditions">
      <H>who we are</H>
      <P>rafa sourdough &amp; cookies (&quot;rafa bakes&quot;, &quot;we&quot;) is a small home bakery in Colorado run by Rafael Anare. We take preorders at rafabakes.com for local pickup. By using this site or placing an order, you agree to these terms.</P>

      <H>SMS Terms</H>
      <P><b>Program:</b> rafa sourdough &amp; cookies text messages.</P>
      <P><b>What you&apos;ll get:</b> if you place an order, we text you an order confirmation and a pickup reminder with the pickup location. If you sign up for drop alerts, we also text you when a new drop opens, usually 1–2 messages a week. You&apos;ll get a confirmation text when you sign up.</P>
      <P><b>How you opt in:</b> by entering your phone number at checkout (order texts only), or by entering your number and checking the consent box in the &quot;never miss a drop&quot; form or at checkout (drop alerts). Consent to receive texts is not a condition of purchase.</P>
      <P><b>Opting out:</b> reply <b>STOP</b> to any message to stop all texts. You&apos;ll get one message confirming you&apos;ve been unsubscribed. To rejoin, sign up again on the website.</P>
      <P><b>Help:</b> reply <b>HELP</b> to any message{email && <>, or email <a href={`mailto:${email}`}>{email}</a></>}.</P>
      <P><b>Message and data rates may apply.</b> Message frequency varies. Carriers are not liable for delayed or undelivered messages.</P>
      <P>See our <Link href="/privacy">Privacy Policy</Link> for how we handle your information.</P>

      <H>orders</H>
      <P>Orders are held until the drop closes. Unpaid Venmo or Zelle orders may be released after that. Pickup times are chosen at checkout.</P>
      <P>Our food is made in a home kitchen that is not subject to state licensure or inspection and that may also process common food allergens.</P>

      <H>contact</H>
      <P>{email ? <>Email <a href={`mailto:${email}`}>{email}</a>.</> : <>Reply HELP to any text from us.</>}</P>
    </LegalPage>
  );
}
