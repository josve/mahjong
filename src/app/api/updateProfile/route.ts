import { NextRequest, NextResponse } from 'next/server';
import {PoolConnection} from "mysql2/promise";
import Connection from '@/lib/connection';
import { auth } from "@/auth";
import {UpdateProfileResponse} from "@/types/api";

export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session || !session.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { color_red, color_green, color_blue, show_previous_round_score } = await req.json();
  const playerId = (session.user as any).playerId;

  if (!playerId) {
    return NextResponse.json({ error: 'Incorrect playerId' }, { status: 500 });
  }

  let connection: PoolConnection | undefined;
  try {
    connection = await Connection.getInstance().getConnection();
    await connection.query(
      `UPDATE Players SET COLOR_RED = ?, COLOR_GREEN = ?, COLOR_BLUE = ?, SHOW_PREVIOUS_ROUND_SCORE = ? WHERE PLAYER_ID = ?`,
      [color_red, color_green, color_blue, show_previous_round_score, playerId]
    );

    const data: UpdateProfileResponse = { success: true };

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  } finally {
    connection?.release();
  }
}
