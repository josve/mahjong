import {PoolConnection} from "mysql2/promise";

/**
 * The teams of a submitted round in seat order around the table.
 * Seat order is the order the teams were chosen in when the match was created (Lag 1–4),
 * so winds are handed out the same way whatever order the score fields were filled in.
 * Teams that are not part of the match keep their submitted order, after the match's teams.
 */
export async function teamIdsInSeatOrder(connection: PoolConnection, matchId: string, scores: object): Promise<string[]> {
  const submitted = Object.keys(scores);
  const [rows]: any = await connection.query(
      'SELECT TEAM_ID_1, TEAM_ID_2, TEAM_ID_3, TEAM_ID_4 FROM Games WHERE GAME_ID = ?',
      [matchId]
  );
  const match = rows[0];
  if (!match) {
    return submitted;
  }
  const seats: string[] = [match.TEAM_ID_1, match.TEAM_ID_2, match.TEAM_ID_3, match.TEAM_ID_4];
  return [
    ...seats.filter((teamId) => submitted.includes(teamId)),
    ...submitted.filter((teamId) => !seats.includes(teamId)),
  ];
}
