import { NextRequest } from 'next/server';
import {ResultSetHeader} from "mysql2/promise";
import {UpdateResultResponse} from "@/types/api";
import {handleResultRequest, ResultRequestError} from "@/lib/resultRequest";
import {calculateRound} from "@/lib/scoring";

export async function POST(req: NextRequest) {
  return handleResultRequest(req, 'Failed to update result', async ({connection, matchId, roundNumber, result}) => {
    // Round 0 only records the starting seats, so it can't be corrected.
    const round = Number(roundNumber);
    if (!Number.isInteger(round) || round < 1) {
      throw new ResultRequestError('round must be a positive whole number', 400);
    }

    for (const {teamId, hand, handScore, isWinner, wind} of calculateRound(result)) {
      const [updated] = await connection.query<ResultSetHeader>(
        "UPDATE Hands SET HAND = ?, HAND_SCORE = ?, IS_WINNER = ?, WIND = ? WHERE GAME_ID = ? AND ROUND = ? AND TEAM_ID = ?",
        [hand, handScore, isWinner, wind, matchId, round, teamId]
      );
      // Counts matched rows, so an unchanged hand is still 1.
      if (updated.affectedRows !== 1) {
        throw new ResultRequestError('Round not found', 404);
      }
    }

    const data: UpdateResultResponse = { message: 'Result updated successfully' };
    return data;
  });
}
