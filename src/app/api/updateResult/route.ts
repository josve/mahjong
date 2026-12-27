import { NextRequest, NextResponse } from 'next/server';
import {PoolConnection} from "mysql2/promise";
import Connection from '@/lib/connection';
import { auth } from "@/auth";
import {UpdateResultResponse} from "@/types/api";
import {calculateRound} from "@/lib/scoring";

export async function POST(req: NextRequest) {

  const body = await req.json();
  const { matchId, scores, round, eastTeam, winner } = body;

  if (process.env.REQUIRE_LOGIN) {
    const session = await auth();

    if (!session || !session.user) {
      return NextResponse.json({error: 'Unauthorized'}, {status: 401});
    }
  }

  let connection: PoolConnection | undefined;
  try {
    const conn = connection = await Connection.getInstance().getConnection();

    await Promise.all(calculateRound({scores, eastTeam, winner}).map(async ({teamId, hand, handScore, isWinner, wind}) => {
      await conn.query(
        "UPDATE Hands SET HAND = ?, HAND_SCORE = ?, IS_WINNER = ?, WIND = ?  WHERE GAME_ID = ? AND ROUND = ? AND TEAM_ID = ?",
        [hand, handScore, isWinner, wind, matchId, round, teamId]
      );
    }));

    const data: UpdateResultResponse = { message: 'Result updated successfully' };

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error('Error updating result:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  } finally {
    connection?.release();
  }
}
