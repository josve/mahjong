import { notFound } from "next/navigation";
import { getMatchById } from "@/lib/dbMatch";
import { MatchWithIdx } from "@/types/db";

/** The match for a match page, or the 404 page when there is no match with this id. */
export async function getMatchOrNotFound(matchId: string): Promise<MatchWithIdx> {
  const match: MatchWithIdx | undefined = await getMatchById(matchId);
  if (!match) {
    notFound();
  }
  return match;
}
