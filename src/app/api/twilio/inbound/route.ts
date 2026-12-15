import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { toE164 } from "@/lib/phone";
import { markOptedIn, markOptedOut } from "@/lib/sms";

// Twilio forwards replies to your number here. Twilio already sends its own STOP/START/HELP
// auto-replies; this just keeps the text list and the baker view in step with them.
const STOP_WORDS = ["STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT", "OPTOUT", "REVOKE"];
const START_WORDS = ["START", "YES", "UNSTOP"];

/** Checks the request really came from Twilio (signed with your auth token). */
function fromTwilio(url: string, params: URLSearchParams, signature: string | null) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token || !signature) return false;
  const data = url + [...params.keys()].sort().map((k) => k + (params.get(k) ?? "")).join("");
  const expected = createHmac("sha1", token).update(data, "utf8").digest("base64");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

const empty = () => new NextResponse("<Response></Response>", { headers: { "Content-Type": "text/xml" } });

export async function POST(req: Request) {
  const params = new URLSearchParams(await req.text());
  const u = new URL(req.url);
  const url = `https://${req.headers.get("host") ?? u.host}${u.pathname}${u.search}`;
  if (!fromTwilio(url, params, req.headers.get("x-twilio-signature"))) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const phone = toE164(params.get("From") ?? "");
  const word = (params.get("OptOutType") || params.get("Body") || "").trim().toUpperCase();
  if (phone && STOP_WORDS.includes(word)) await markOptedOut(phone);
  else if (phone && START_WORDS.includes(word)) await markOptedIn(phone);
  return empty();
}
