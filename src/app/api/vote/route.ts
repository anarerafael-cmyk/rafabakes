import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/server";
import { VOTER_COOKIE } from "@/lib/polls";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let b: { pollId?: string; option?: number };
  try {
    b = await req.json();
  } catch {
    return fail("Something went wrong. Please try again.");
  }
  const db = getDb();
  if (!db) return fail("Voting isn't switched on yet.", 503);

  const { data: poll } = await db.from("polls").select("id, options, active").eq("id", String(b.pollId)).maybeSingle();
  if (!poll || !poll.active) return fail("This vote has ended.", 409);
  const option = Math.floor(Number(b.option));
  if (!(option >= 0 && option < poll.options.length)) return fail("Pick one of the options.");

  // An anonymous id in a cookie keeps it to one vote per person.
  const jar = await cookies();
  let voter = jar.get(VOTER_COOKIE)?.value;
  if (!voter || !/^[0-9a-f-]{36}$/.test(voter)) {
    voter = crypto.randomUUID();
    jar.set(VOTER_COOKIE, voter, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  }

  const { error } = await db.from("poll_votes").insert({ poll_id: poll.id, option_index: option, voter });
  if (error && error.code !== "23505") {
    console.error("vote failed", error);
    return fail("We couldn't save your vote. Please try again.", 500);
  }
  return NextResponse.json({ ok: true, already: error?.code === "23505" });
}
