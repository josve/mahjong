import {NextRequest, NextResponse} from 'next/server';
import Connection from '@/lib/connection';
import {PoolConnection} from "mysql2/promise";
import { auth } from "@/auth";
import {AddResultResponse} from "@/types/api";
import {teamIdsInSeatOrder} from "@/lib/seatOrder";

async function getNewRoundIndex(connection: PoolConnection, matchId: string) {
  const [latestRoundResult]: any = await connection.query(
      'SELECT MAX(ROUND) as latestRound FROM Hands WHERE GAME_ID = ?',
      [matchId]
  );
  const latestRound = latestRoundResult[0]?.latestRound || 0;
  return latestRound + 1;
}

function calculateHandScore(teamIds: string[], i: number, scores: any, hand: any, teamId: string, eastTeam: string, winner: string) {
  let handScore = 0;
  // Calculate the hand score based on the difference with other players
  for (let j = 0; j < teamIds.length; j++) {
    if (i !== j) {
      const otherHand = scores[teamIds[j]];
      let difference = hand - otherHand;
      if (teamId === eastTeam || teamIds[j] === eastTeam) {
        difference *= 2;
      }
      if (teamId === winner) {
        handScore += difference < 0 ? 0 : difference;
      } else {
        handScore += difference;
      }
    }
  }
  return handScore;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { scores, eastTeam, winner, matchId, round } = body;

  if (process.env.REQUIRE_LOGIN) {
    const session = await auth();

    if (!session || !session.user) {
      return NextResponse.json({error: 'Unauthorized'}, {status: 401});
    }
  }

  const windOrder = ['E', 'N', 'W', 'S'];

  let connection: PoolConnection | undefined;
  try {
    connection = await Connection.getInstance().getConnection();
    const teamIds = await teamIdsInSeatOrder(connection, matchId, scores);
    const eastIndex = teamIds.indexOf(eastTeam);
    const newRound = await getNewRoundIndex(connection, matchId);

    // The form says which round it registers. If that round already exists
    // (a double click, or another device got there first), don't add it again.
    if (round !== newRound) {
      return NextResponse.json({ error: `Round ${round} is already registered` }, { status: 409 });
    }

    // All four hands are saved together, or none of them.
    await connection.beginTransaction();
    for (let i = 0; i < teamIds.length; i++) {
      const teamId = teamIds[i];
      const hand = scores[teamId];
      let handScore = calculateHandScore(teamIds, i, scores, hand, teamId, eastTeam, winner);
      const wind = windOrder[(i - eastIndex + 4) % 4];

      await connection.query(
        'INSERT INTO Hands (GAME_ID, TEAM_ID, HAND, HAND_SCORE, IS_WINNER, WIND, ROUND, TIME) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [matchId, teamId, hand, handScore, teamId === winner, wind, newRound, new Date()]
      );
    }
    await connection.commit();

    const data: AddResultResponse = { message: 'Results added successfully' };
    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    try {
      await connection?.rollback();
    } catch (rollbackError) {
      console.error('Error rolling back results:', rollbackError);
    }
    // Two devices registered the same round at the same moment and the other one won.
    if (error?.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Round is already registered' }, { status: 409 });
    }
    console.error('Error adding results:', error);
    return NextResponse.json({ error: 'Failed to add results' }, { status: 500 });
  } finally {
    connection?.release();
  }
}
