import { NextRequest, NextResponse } from 'next/server';
import {PoolConnection} from "mysql2/promise";
import Connection from '@/lib/connection';
import { auth } from "@/auth";
import {UpdateResultResponse} from "@/types/api";
import {validateResult} from "@/lib/resultValidation";
import {calculateRound} from "@/lib/scoring";

export async function POST(req: NextRequest) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({error: 'Invalid JSON'}, {status: 400});
  }
  const { matchId, eastTeam, winner } = body ?? {};
  let { scores } = body ?? {};

  if (process.env.REQUIRE_LOGIN) {
    const session = await auth();

    if (!session || !session.user) {
      return NextResponse.json({error: 'Unauthorized'}, {status: 401});
    }
  }

  // Round 0 only records the starting seats, so it can't be corrected.
  const round = Number(body?.round);
  if (!Number.isInteger(round) || round < 1) {
    return NextResponse.json({ error: 'round must be a positive whole number' }, { status: 400 });
  }

  let connection: PoolConnection | undefined;
  try {
    connection = await Connection.getInstance().getConnection();

    const [matchRows]: any = await connection.query(
      'SELECT TIME, TEAM_ID_1, TEAM_ID_2, TEAM_ID_3, TEAM_ID_4 FROM Games WHERE GAME_ID = ?',
      [matchId]
    );
    if (!matchRows[0]) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 });
    }
    const validationError = validateResult(matchRows[0], scores, eastTeam, winner);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }
    // The form sends changed scores as text; store them as numbers.
    scores = Object.fromEntries(Object.entries(scores).map(([teamId, hand]) => [teamId, Number(hand)]));

    // All four hands are corrected together, or none of them.
    await connection.beginTransaction();
    for (const {teamId, hand, handScore, isWinner, wind} of calculateRound({scores, eastTeam, winner})) {
      const [result]: any = await connection.query(
        "UPDATE Hands SET HAND = ?, HAND_SCORE = ?, IS_WINNER = ?, WIND = ? WHERE GAME_ID = ? AND ROUND = ? AND TEAM_ID = ?",
        [hand, handScore, isWinner, wind, matchId, round, teamId]
      );
      // Counts matched rows, so an unchanged hand is still 1.
      if (result.affectedRows !== 1) {
        await connection.rollback();
        return NextResponse.json({ error: 'Round not found' }, { status: 404 });
      }
    }
    await connection.commit();

    const data: UpdateResultResponse = { message: 'Result updated successfully' };

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    try {
      await connection?.rollback();
    } catch (rollbackError) {
      console.error('Error rolling back updated result:', rollbackError);
    }
    console.error('Error updating result:', error);
    return NextResponse.json({ error: 'Failed to update result' }, { status: 500 });
  } finally {
    connection?.release();
  }
}
