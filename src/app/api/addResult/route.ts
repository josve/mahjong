import {NextRequest} from 'next/server';
import {PoolConnection, RowDataPacket} from "mysql2/promise";
import {AddResultResponse} from "@/types/api";
import {handleResultRequest, ResultRequestError} from "@/lib/resultRequest";
import {calculateRound} from "@/lib/scoring";

interface LatestRoundRow extends RowDataPacket {
  latestRound: number | null;
}

async function getNewRoundIndex(connection: PoolConnection, matchId: string) {
  const [rows] = await connection.query<LatestRoundRow[]>(
      'SELECT MAX(ROUND) as latestRound FROM Hands WHERE GAME_ID = ?',
      [matchId]
  );
  return (rows[0]?.latestRound ?? 0) + 1;
}

export async function POST(req: NextRequest) {
  return handleResultRequest(req, 'Failed to add results', async ({connection, matchId, roundNumber, result}) => {
    const newRound = await getNewRoundIndex(connection, matchId);

    // The form says which round it registers. If that round already exists
    // (a double click, or another device got there first), don't add it again.
    if (roundNumber !== newRound) {
      throw new ResultRequestError(`Round ${roundNumber} is already registered`, 409);
    }

    try {
      for (const {teamId, hand, handScore, isWinner, wind} of calculateRound(result)) {
        await connection.query(
          'INSERT INTO Hands (GAME_ID, TEAM_ID, HAND, HAND_SCORE, IS_WINNER, WIND, ROUND, TIME) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [matchId, teamId, hand, handScore, isWinner, wind, newRound, new Date()]
        );
      }
    } catch (error) {
      // Two devices registered the same round at the same moment and the other one won.
      if (error instanceof Error && 'code' in error && error.code === 'ER_DUP_ENTRY') {
        throw new ResultRequestError('Round is already registered', 409);
      }
      throw error;
    }

    const data: AddResultResponse = { message: 'Results added successfully' };
    return data;
  });
}
