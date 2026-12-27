import "server-only";
import {getHandsByGameId} from "@/lib/dbMatch";
import {queryRows} from "@/lib/db/query";
import {Game, GameWithHands} from "@/types/db";

export async function getAllMatches(): Promise<Game[]> {
  return queryRows<Game>("SELECT * FROM Games WHERE IS_TEST = 0 ORDER BY TIME DESC");
}

export default async function fetchMatches(desc: boolean = false): Promise<GameWithHands[]> {
  const games = await queryRows<Game>(
    "SELECT * FROM Games WHERE IS_TEST = 0 ORDER BY TIME " + (desc ? "DESC" : "ASC")
  );

  const gamesWithHands: GameWithHands[] = [];
  for (const game of games) {
    gamesWithHands.push({...game, hands: await getHandsByGameId(game.GAME_ID)});
  }
  return gamesWithHands;
}
