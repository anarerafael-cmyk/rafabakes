"use server";

import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/server";
import { smsReady, textEveryone, textPickupReminders, withBrandAndStop } from "@/lib/sms";

async function ready() {
  if (!(await isAdmin())) throw new Error("Not signed in");
  const db = getDb();
  if (!db || !smsReady()) throw new Error("Texting is off");
  return db;
}

export async function sendDropAlert(form: FormData) {
  const db = await ready();
  const id = String(form.get("id"));
  const message = String(form.get("message") ?? "").slice(0, 320);
  if (form.get("sure") !== "on" || !message.trim()) return;
  // Claim the drop first so a double tap can't text everyone twice.
  const { data: claimed } = await db.from("drops").update({ alert_texted_at: new Date().toISOString() })
    .eq("id", id).is("alert_texted_at", null).select("id");
  if (!claimed?.length) return;
  const sent = await textEveryone(withBrandAndStop(message));
  await db.from("drops").update({ alert_texted_count: sent }).eq("id", id);
  revalidatePath("/admin");
}

export async function sendRemindersNow(form: FormData) {
  await ready();
  await textPickupReminders(String(form.get("id")));
  revalidatePath("/admin");
}
