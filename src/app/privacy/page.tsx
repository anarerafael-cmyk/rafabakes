import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { H, LegalPage, P } from "../legal";

export const metadata: Metadata = { title: "Privacy Policy · rafa sourdough & cookies" };

export default function PrivacyPage() {
  const email = SITE.contactEmail;
  return (
    <LegalPage title="Privacy Policy">
      <P>This Privacy Policy explains how rafa sourdough &amp; cookies (&quot;rafa bakes&quot;, &quot;we&quot;), a home bakery in Colorado, collects and uses your information on rafabakes.com and through our text messages.</P>

      <H>what we collect</H>
      <P>Your name, phone number, what you order, your pickup time and how you paid, plus anything you choose to send us, such as reviews and bake ideas.</P>

      <H>how we use it</H>
      <P>To make and hand off your order, to send the text messages you agreed to (order confirmations, pickup reminders and, if you signed up, new-drop alerts), and to improve what we bake.</P>

      <H>sharing</H>
      <P><b>We do not sell or share your SMS opt-in data or personal information with third parties for marketing purposes.</b> No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Text messaging opt-in data and consent will not be shared with any third parties.</P>
      <P>We only use trusted service providers to run the site, such as website hosting, our order database, card payments (Stripe) and text message delivery, and only so they can do that job.</P>

      <H>payments</H>
      <P>Card payments are handled by Stripe. Venmo and Zelle payments happen in those apps. We never see or store your card number.</P>

      <H>your choices</H>
      <P>Reply STOP to any text to stop messages. To see, change or delete your information, {email ? <>email <a href={`mailto:${email}`}>{email}</a></> : <>reply HELP to any text</>}.</P>
      <P>See our <Link href="/terms">Terms &amp; Conditions</Link>, including our SMS Terms.</P>
    </LegalPage>
  );
}
