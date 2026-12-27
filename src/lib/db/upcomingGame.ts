import "server-only";

import { execute, queryRows } from "@/lib/db/query";
import { UpcomingGame } from "@/types/db";

export async function getNextUpcomingGame(): Promise<UpcomingGame | null> {
    const games = await queryRows<UpcomingGame>(`
      SELECT id, game_time, meeting_link, created_at
      FROM upcoming_games
      WHERE game_time > NOW()
      ORDER BY game_time ASC
      LIMIT 1
    `);
    return games[0] ?? null;
}

export async function getAllUpcomingGames(): Promise<UpcomingGame[]> {
    return queryRows<UpcomingGame>(`
      SELECT id, game_time, meeting_link, created_at
      FROM upcoming_games
      WHERE game_time > NOW()
      ORDER BY game_time ASC
    `);
}

/** Returns the id of the new game. */
export async function createUpcomingGame(gameTime: Date, meetingLink?: string | null): Promise<number> {
    const result = await execute(
        "INSERT INTO upcoming_games (game_time, meeting_link) VALUES (?, ?)",
        [gameTime, meetingLink || null]
    );
    return result.insertId;
}

/** Returns false if there is no such game. */
export async function updateUpcomingGame(gameId: number, gameTime: Date, meetingLink?: string | null): Promise<boolean> {
    const result = await execute(
        "UPDATE upcoming_games SET game_time = ?, meeting_link = ? WHERE id = ?",
        [gameTime, meetingLink || null, gameId]
    );
    return result.affectedRows > 0;
}

/** Returns false if there is no such game. */
export async function deleteUpcomingGame(gameId: number): Promise<boolean> {
    const result = await execute("DELETE FROM upcoming_games WHERE id = ?", [gameId]);
    return result.affectedRows > 0;
}
