import { defaultDropAlert, smsReady } from "@/lib/sms";
import SubmitButton from "./SubmitButton";
import { sendDropAlert, sendRemindersNow } from "./textActions";

type Props = {
  drop: { id: string; opens_at: string; closes_at: string; pickup_location: string; alert_texted_at?: string | null; alert_texted_count?: number | null };
  productNames: string[];
  listSize: number;
  orders: { total: number; reminded: number };
};

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });

export default function TextsCard({ drop, productNames, listSize, orders }: Props) {
  if (!smsReady()) {
    return (
      <section className="card panel" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <h2 style={{ fontSize: 24 }}>texts</h2>
        <p className="allergens" style={{ margin: 0 }}>Texting switches on once Twilio approves you and the Twilio values are in Vercel.</p>
      </section>
    );
  }
  const now = Date.now();
  const open = new Date(drop.opens_at).getTime() <= now && new Date(drop.closes_at).getTime() > now;
  const toRemind = orders.total - orders.reminded;

  return (
    <section className="card panel" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <h2 style={{ fontSize: 24 }}>texts</h2>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <b style={{ fontSize: 15 }}>drop alert</b>
        {drop.alert_texted_at ? (
          <p className="allergens" style={{ margin: 0 }}>
            Sent {when(drop.alert_texted_at)}{drop.alert_texted_count != null ? ` to ${drop.alert_texted_count} ${drop.alert_texted_count === 1 ? "person" : "people"}` : ""}.
          </p>
        ) : !open ? (
          <p className="allergens" style={{ margin: 0 }}>You can text your list once this drop opens.</p>
        ) : listSize === 0 ? (
          <p className="allergens" style={{ margin: 0 }}>No one is on your text list yet.</p>
        ) : (
          <form action={sendDropAlert} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <input type="hidden" name="id" value={drop.id} />
            <textarea name="message" className="input textarea" rows={4} maxLength={320} defaultValue={defaultDropAlert(productNames)} style={{ resize: "vertical" }} />
            <label className="check" style={{ fontSize: 13, fontWeight: 700 }}>
              <input type="checkbox" name="sure" required /> Text this to {listSize} {listSize === 1 ? "person" : "people"} now
            </label>
            <SubmitButton className="cta" busyText="Sending…">Send drop alert</SubmitButton>
          </form>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <b style={{ fontSize: 15 }}>pickup reminders</b>
        <p className="allergens" style={{ margin: 0 }}>
          {orders.total === 0 ? "No orders yet." : `${orders.reminded} of ${orders.total} sent.`} They go out on their own around 6 PM the night before pickup.
          {!drop.pickup_location && " Add a pickup spot to this drop so the reminder says where to go."}
        </p>
        {toRemind > 0 && (
          <form action={sendRemindersNow}>
            <input type="hidden" name="id" value={drop.id} />
            <SubmitButton className="mini" busyText="Sending…">Text {toRemind} reminder{toRemind === 1 ? "" : "s"} now</SubmitButton>
          </form>
        )}
      </div>
    </section>
  );
}
