import "server-only";
import { getDb, siteUrl } from "./server";
import { isoToDenverLocal } from "./denver";
import { toE164 } from "./phone";

/** Texting switches on once all three Twilio values are in Vercel. */
export function smsReady() {
  return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_MESSAGING_SERVICE_SID);
}

const OPTED_OUT = 21610; // Twilio: this person replied STOP

/** They replied STOP: off the drop list, and flagged so Rafael knows order texts won't reach them. */
export async function markOptedOut(phone: string) {
  const db = getDb();
  if (!db) return;
  const now = new Date().toISOString();
  await db.from("subscribers").update({ unsubscribed_at: now }).eq("phone", phone).is("unsubscribed_at", null);
  await db.from("sms_optouts").upsert({ phone, opted_out_at: now }, { onConflict: "phone" });
}

/** They replied START: texts work again, and they're back on the drop list if they were on it before. */
export async function markOptedIn(phone: string) {
  const db = getDb();
  if (!db) return;
  await db.from("sms_optouts").delete().eq("phone", phone);
  await db.from("subscribers").update({ unsubscribed_at: null }).eq("phone", phone);
}

/**
 * Swaps fancy punctuation (– ’ “ … and emoji-free lookalikes) for plain ASCII. One fancy character
 * makes a whole text bill at 70 characters per segment instead of 160, roughly doubling the cost.
 */
export function plainText(body: string) {
  return body
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/[\u00A0\u202F]/g, " ")
    .replace(/[\u00B7\u2022]/g, "-");
}

/** Sends one text. Never throws: a texting problem must not break an order. */
export async function sendSms(phone: string, body: string): Promise<boolean> {
  const to = toE164(phone);
  if (!smsReady() || !to) return false;
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, MessagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID!, Body: plainText(body) }),
    });
    if (res.ok) return true;
    const err = await res.json().catch(() => ({}));
    if (err?.code === OPTED_OUT) {
      // Keep the text list in step with Twilio's STOP list.
      await markOptedOut(to);
    } else {
      console.error("text failed", res.status, err?.code, err?.message);
    }
    return false;
  } catch (e) {
    console.error("text failed", e);
    return false;
  }
}

const BRAND = "Rafa Bakes";
const STOP = "Reply STOP to opt out.";
const first = (name: string) => name.trim().split(/\s+/)[0] || "friend";
const METHOD: Record<string, string> = { venmo: "Venmo", zelle: "Zelle" };

/** "Sat 12/19, 9–10 AM" from the drop's pickup date and the order's slot. */
function pickupWhen(slot: string, pickupDate?: string | null) {
  if (!pickupDate) return slot;
  const d = new Date(pickupDate + "T12:00:00Z");
  const day = d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const md = `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
  const rest = slot.startsWith(day) ? slot.slice(day.length).trim() : slot;
  return `${day} ${md}${rest ? ", " + rest : ""}`;
}

export const welcomeText = () =>
  `${BRAND}: you're signed up for drop alerts! We'll text you when a new drop opens, about 1-2 msgs/week. Msg & data rates may apply. Reply HELP for help, STOP to opt out.`;

/** Puts the brand at the front and the STOP line at the end if Rafael's wording left them out. */
export function withBrandAndStop(body: string) {
  let t = body.trim();
  if (!t.toLowerCase().startsWith(BRAND.toLowerCase())) t = `${BRAND}: ${t}`;
  if (!/reply stop/i.test(t)) t = `${t} ${STOP}`;
  return t;
}

export function defaultDropAlert(names: string[]) {
  const list = names.length > 3 ? names.slice(0, 3).join(", ") + " & more" : names.join(", ").replace(/, ([^,]*)$/, " & $1");
  return `${BRAND}: this week's drop is open! ${list ? list + ". " : ""}Order at rafabakes.com. ${STOP}`;
}

type OrderForText = {
  id: string; code: string; customer_name: string; customer_phone: string; pickup_slot: string;
  payment_method: string; status: string;
  drops: { pickup_date: string | null; pickup_location: string } | null;
};

async function loadOrder(orderId: string) {
  const { data } = await getDb()!.from("orders")
    .select("id, code, customer_name, customer_phone, pickup_slot, payment_method, status, confirm_texted_at, drops(pickup_date, pickup_location)")
    .eq("id", orderId).maybeSingle();
  return data as (OrderForText & { confirm_texted_at: string | null }) | null;
}

/** Order confirmation. Sent once: right away for Venmo/Zelle, after payment for card. */
export async function textOrderConfirmation(orderId: string) {
  if (!smsReady() || !getDb()) return;
  const o = await loadOrder(orderId);
  if (!o || o.confirm_texted_at || o.status === "cancelled") return;
  const pay = o.status === "paid" ? "Paid, thank you!" : `Please pay by ${METHOD[o.payment_method] ?? "Venmo or Zelle"} with ${o.code} in the note.`;
  const body = `${BRAND}: thanks ${first(o.customer_name)}! Your order ${o.code} is in. Pickup ${pickupWhen(o.pickup_slot, o.drops?.pickup_date)}. ${pay} Details: ${siteUrl()}/order/${o.code} ${STOP}`;
  if (await sendSms(o.customer_phone, body)) {
    await getDb()!.from("orders").update({ confirm_texted_at: new Date().toISOString() }).eq("id", o.id);
  }
}

function reminderText(o: OrderForText) {
  const where = o.drops?.pickup_location ? ` at ${o.drops.pickup_location}` : "";
  const pay = o.status === "pending" && o.payment_method !== "card"
    ? ` Still need to pay? ${METHOD[o.payment_method]} with ${o.code} in the note.` : "";
  return `${BRAND}: see you soon, ${first(o.customer_name)}! Pickup ${pickupWhen(o.pickup_slot, o.drops?.pickup_date)}${where}.${pay} ${STOP}`;
}

/** Pickup reminders for one drop, skipping anyone already reminded. Returns how many went out. */
export async function textPickupReminders(dropId: string) {
  const db = getDb();
  if (!smsReady() || !db) return 0;
  const { data } = await db.from("orders")
    .select("id, code, customer_name, customer_phone, pickup_slot, payment_method, status, drops(pickup_date, pickup_location)")
    .eq("drop_id", dropId).neq("status", "cancelled").is("reminder_texted_at", null);
  // Card checkouts that were never finished aren't real orders.
  const orders = ((data ?? []) as unknown as OrderForText[]).filter((o) => !(o.status === "pending" && o.payment_method === "card"));
  let sent = 0;
  for (const o of orders) {
    if (await sendSms(o.customer_phone, reminderText(o))) {
      sent++;
      await db.from("orders").update({ reminder_texted_at: new Date().toISOString() }).eq("id", o.id);
    }
  }
  return sent;
}

/** Night-before reminders: every drop whose pickup day is tomorrow in Denver. */
export async function textTomorrowsReminders() {
  const db = getDb();
  if (!smsReady() || !db) return 0;
  const today = isoToDenverLocal(new Date().toISOString()).slice(0, 10);
  const t = new Date(today + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + 1);
  const tomorrow = t.toISOString().slice(0, 10);
  const { data: drops } = await db.from("drops").select("id").eq("pickup_date", tomorrow);
  let sent = 0;
  for (const d of drops ?? []) sent += await textPickupReminders(d.id);
  return sent;
}

/** Texts everyone on the list, a few at a time. Returns how many went out. */
export async function textEveryone(body: string) {
  const db = getDb();
  if (!smsReady() || !db) return 0;
  const { data } = await db.from("subscribers").select("phone").is("unsubscribed_at", null);
  const phones = (data ?? []).map((r) => r.phone as string);
  let sent = 0;
  for (let i = 0; i < phones.length; i += 5) {
    const results = await Promise.all(phones.slice(i, i + 5).map((p) => sendSms(p, body)));
    sent += results.filter(Boolean).length;
  }
  return sent;
}

/** Welcome text, only for someone new to the list (or rejoining after STOP). */
export async function isNewSubscriber(phone: string) {
  const { data } = await getDb()!.from("subscribers").select("unsubscribed_at").eq("phone", phone).maybeSingle();
  return !data || data.unsubscribed_at !== null;
}
