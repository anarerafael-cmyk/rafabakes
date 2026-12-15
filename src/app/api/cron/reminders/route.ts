import { NextResponse } from "next/server";
import { smsReady, textTomorrowsReminders } from "@/lib/sms";

// Vercel runs this every evening (see vercel.json) to text tomorrow's pickup reminders.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  if (!smsReady()) return NextResponse.json({ sent: 0, note: "Texting is off" });
  return NextResponse.json({ sent: await textTomorrowsReminders() });
}
