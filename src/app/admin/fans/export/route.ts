import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/server";

// Downloads the text list as a spreadsheet-friendly CSV. Baker only.
export async function GET() {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });
  const db = getDb();
  if (!db) return new Response("Database not connected", { status: 503 });
  const { data } = await db.from("subscribers").select("name, phone, source, created_at").is("unsubscribed_at", null).order("created_at");
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["name", "phone", "how they joined", "joined"], ...(data ?? []).map((s) => [s.name, s.phone, s.source, s.created_at])];
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="rafa-text-list.csv"' },
  });
}
