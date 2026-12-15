/** US phone number -> "+1XXXXXXXXXX", or null if it isn't 10 digits (11 with a leading 1). */
export function toE164(input: string): string | null {
  let d = String(input ?? "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length !== 10 || d[0] === "0" || d[0] === "1") return null;
  return "+1" + d;
}

/** "+13035551234" -> "(303) 555-1234" */
export function prettyPhone(e164: string) {
  const d = e164.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : e164;
}

/** The exact words people agree to when they sign up for drop texts. */
export const TEXT_CONSENT =
  "I agree to get recurring texts from rafa sourdough & cookies (rafa bakes) when a new drop opens, about 1–2 a week. Consent is not a condition of purchase. Msg & data rates may apply. Reply STOP to opt out, HELP for help.";

/** Shown under the checkout phone box: order texts. */
export const ORDER_TEXT_NOTE =
  "We'll text you an order confirmation and a pickup reminder with the location. Msg & data rates may apply. Reply STOP to opt out.";
