import "server-only";
import { cookies } from "next/headers";
import { getDb } from "./server";

export const VOTER_COOKIE = "rafa_voter";

export type PollView = { id: string; question: string; options: string[]; counts: number[]; myVote: number | null };

/** The vote that's running now, with totals and this visitor's pick. Null if none (or not set up yet). */
export async function getActivePoll(): Promise<PollView | null> {
  const db = getDb();
  if (!db) return null;
  const { data, error } = await db.from("polls").select("id, question, options").eq("active", true)
    .order("created_at", { ascending: false }).limit(1);
  if (error || !data?.length) return null;
  const poll = data[0] as { id: string; question: string; options: string[] };
  const { data: votes } = await db.from("poll_votes").select("option_index, voter").eq("poll_id", poll.id);
  const counts = poll.options.map(() => 0);
  const voter = (await cookies()).get(VOTER_COOKIE)?.value;
  let myVote: number | null = null;
  for (const v of votes ?? []) {
    if (v.option_index < counts.length) counts[v.option_index]++;
    if (voter && v.voter === voter) myVote = v.option_index;
  }
  return { ...poll, counts, myVote };
}
