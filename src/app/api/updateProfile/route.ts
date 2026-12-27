import { NextRequest, NextResponse } from 'next/server';
import {execute} from '@/lib/db/query';
import { auth } from "@/auth";
import {unauthorizedResponse} from "@/lib/login";
import {UpdateProfileResponse} from "@/types/api";

export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session?.user) {
    return unauthorizedResponse();
  }

  const { color_red, color_green, color_blue, show_previous_round_score } = await req.json();
  const playerId = session.user.playerId;

  if (!playerId) {
    return NextResponse.json({ error: 'Incorrect playerId' }, { status: 500 });
  }

  try {
    await execute(
      `UPDATE Players SET COLOR_RED = ?, COLOR_GREEN = ?, COLOR_BLUE = ?, SHOW_PREVIOUS_ROUND_SCORE = ? WHERE PLAYER_ID = ?`,
      [color_red, color_green, color_blue, show_previous_round_score, playerId]
    );

    const data: UpdateProfileResponse = { success: true };

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error('Error updating profile:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
