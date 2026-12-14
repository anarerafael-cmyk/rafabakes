import "server-only";
import { getDb } from "./server";
import type { Drop } from "./types";

/** Sample drop shown only when the database isn't connected yet (local preview). */
const SAMPLE: Drop = {
  id: "sample",
  title: "this week's drop",
  opensAt: new Date(Date.now() - 864e5).toISOString(),
  closesAt: new Date(Date.now() + 3 * 864e5).toISOString(),
  pickupLabel: "Sat, 9–11 AM",
  pickupLocation: "[YOUR PICKUP SPOT]",
  pickupSlots: ["Sat 9–10 AM", "Sat 10–11 AM"],
  items: [
    {
      dropItemId: "sample-plain",
      name: "plain sourdough",
      description: "Flour, water, salt, sourdough culture. Naturally fermented, no preservatives.",
      priceCents: 800,
      allergens: ["wheat"],
      imageUrl: "/plain-sourdough.jpg",
      badge: "small batch",
      left: 12,
    },
    {
      dropItemId: "sample-cookie",
      name: "chocolate chip walnut (6)",
      description: "Half dozen per box.",
      priceCents: 1200,
      allergens: ["wheat", "milk", "eggs", "walnuts"],
      imageUrl: null,
      badge: "new",
      left: 10,
    },
  ],
};

export type DropResult =
  | { state: "open"; drop: Drop; preview: boolean }
  | { state: "upcoming"; drop: Drop }
  | { state: "none" };

/** The drop that's open now, or else the next one coming up. */
export async function getCurrentDrop(): Promise<DropResult> {
  const db = getDb();
  if (!db) return { state: "open", drop: SAMPLE, preview: true };

  const now = new Date().toISOString();
  const { data: drops, error } = await db
    .from("drops")
    .select("*")
    .gte("closes_at", now)
    .order("opens_at", { ascending: true })
    .limit(1);
  if (error) throw error;
  const d = drops?.[0];
  if (!d) return { state: "none" };

  const drop = await loadDrop(db, d);

  return new Date(d.opens_at) > new Date() ? { state: "upcoming", drop } : { state: "open", drop, preview: false };
}

type Db = NonNullable<ReturnType<typeof getDb>>;
type DropRow = { id: string; title: string; opens_at: string; closes_at: string; pickup_label: string; pickup_location: string; pickup_slots: string[] };

/** One drop with its menu and how many of each are left. */
async function loadDrop(db: Db, d: DropRow): Promise<Drop> {
  const { data: rows, error: e2 } = await db
    .from("drop_items")
    .select("id, cap, sort, product_id, products(name, description, price_cents, allergens, image_url, badge)")
    .eq("drop_id", d.id)
    .order("sort");
  if (e2) throw e2;

  const ids = (rows ?? []).map((r) => r.id);
  const { data: stock } = await db
    .from("drop_item_stock")
    .select("drop_item_id, sold")
    .in("drop_item_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const sold = new Map((stock ?? []).map((s) => [s.drop_item_id, s.sold as number]));

  return {
    id: d.id,
    title: d.title,
    opensAt: d.opens_at,
    closesAt: d.closes_at,
    pickupLabel: d.pickup_label,
    pickupLocation: d.pickup_location,
    pickupSlots: d.pickup_slots,
    items: (rows ?? []).map((r) => {
      // Supabase types a joined row loosely; it's a single product here.
      const p = r.products as unknown as {
        name: string; description: string; price_cents: number;
        allergens: string[]; image_url: string | null; badge: string | null;
      };
      return {
        dropItemId: r.id,
        name: p.name,
        description: p.description,
        priceCents: p.price_cents,
        allergens: p.allergens,
        imageUrl: p.image_url,
        badge: p.badge,
        left: Math.max(0, r.cap - (sold.get(r.id) ?? 0)),
        productId: r.product_id,
        cap: r.cap,
      };
    }),
  };
}

export type LastDrop = {
  drop: Drop;
  allSoldOut: boolean;
  soldOutAfterHours: number | null; // how long after opening the last bake sold out
};

/** The most recent drop that has closed, with what sold out (from real orders). */
export async function getLastDrop(): Promise<LastDrop | null> {
  const db = getDb();
  if (!db) return null;
  const { data } = await db.from("drops").select("*").lt("closes_at", new Date().toISOString())
    .order("closes_at", { ascending: false }).limit(1);
  const d = data?.[0] as DropRow | undefined;
  if (!d) return null;
  const drop = await loadDrop(db, d);
  const allSoldOut = drop.items.length > 0 && drop.items.every((i) => i.left === 0);
  let soldOutAfterHours: number | null = null;
  if (allSoldOut) {
    // Replay orders in time order to find when the last bake hit its cap.
    const { data: orders } = await db.from("orders").select("created_at, status, order_items(drop_item_id, quantity)")
      .eq("drop_id", d.id).neq("status", "cancelled").order("created_at");
    const caps = new Map(drop.items.map((i) => [i.dropItemId, i.cap ?? 0]));
    const sold = new Map<string, number>();
    for (const o of orders ?? []) {
      for (const it of o.order_items as { drop_item_id: string; quantity: number }[]) sold.set(it.drop_item_id, (sold.get(it.drop_item_id) ?? 0) + it.quantity);
      if ([...caps].every(([id, cap]) => (sold.get(id) ?? 0) >= cap)) {
        soldOutAfterHours = (new Date(o.created_at).getTime() - new Date(d.opens_at).getTime()) / 3600e3;
        break;
      }
    }
  }
  return { drop, allSoldOut, soldOutAfterHours };
}

/** Products that were on the menu of any drop before this one ("back again" vs "new"). */
export async function productsSeenBefore(dropOpensAt: string): Promise<Set<string>> {
  const db = getDb();
  if (!db) return new Set();
  const { data: earlier } = await db.from("drops").select("id").lt("opens_at", dropOpensAt);
  const ids = (earlier ?? []).map((d) => d.id);
  if (!ids.length) return new Set();
  const { data } = await db.from("drop_items").select("product_id").in("drop_id", ids);
  return new Set((data ?? []).map((r) => r.product_id as string));
}
