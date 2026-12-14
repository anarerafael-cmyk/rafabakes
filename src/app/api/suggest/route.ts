import { NextResponse } from "next/server";
import { getDb } from "@/lib/server";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let b: { name?: string; kind?: string; body?: string; website?: string };
  try {
    b = await req.json();
  } catch {
    return fail("Something went wrong. Please try again.");
  }
  if (b.website) return NextResponse.json({ ok: true }); // bot trap

  const body = String(b.body ?? "").trim().slice(0, 400);
  if (body.length < 2) return fail("Tell me what you'd love to see!");
  const kind = ["bake", "inclusion", "other"].includes(String(b.kind)) ? String(b.kind) : "bake";
  const name = String(b.name ?? "").trim().slice(0, 40) || null;

  const db = getDb();
  if (!db) return fail("Suggestions aren't switched on yet.", 503);
  const { error } = await db.from("suggestions").insert({ name, kind, body });
  if (error) {
    console.error("suggestion failed", error);
    return fail("We couldn't save that. Please try again.", 500);
  }
  return NextResponse.json({ ok: true });
}
