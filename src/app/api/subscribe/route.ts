import { NextResponse, after } from "next/server";
import { getDb } from "@/lib/server";
import { TEXT_CONSENT, toE164 } from "@/lib/phone";
import { isNewSubscriber, sendSms, welcomeText } from "@/lib/sms";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let b: { phone?: string; name?: string; agree?: boolean; website?: string };
  try {
    b = await req.json();
  } catch {
    return fail("Something went wrong. Please try again.");
  }
  if (b.website) return NextResponse.json({ ok: true }); // bot trap

  const phone = toE164(String(b.phone ?? ""));
  if (!phone) return fail("Please enter a 10-digit US phone number.");
  if (b.agree !== true) return fail("Please tick the box to agree to drop texts.");
  const name = String(b.name ?? "").trim().slice(0, 40) || null;

  const db = getDb();
  if (!db) return fail("Sign-ups aren't switched on yet.", 503);

  const isNew = await isNewSubscriber(phone);
  // Signing up again re-subscribes someone who opted out earlier.
  const { error } = await db.from("subscribers").upsert(
    { phone, name, source: "signup", consent_text: TEXT_CONSENT, unsubscribed_at: null, created_at: new Date().toISOString() },
    { onConflict: "phone" },
  );
  if (error) {
    console.error("subscribe failed", error);
    return fail("We couldn't sign you up. Please try again.", 500);
  }
  if (isNew) after(() => sendSms(phone, welcomeText()));
  return NextResponse.json({ ok: true });
}
