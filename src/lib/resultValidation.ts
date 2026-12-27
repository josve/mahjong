import {ACTIVE_MATCH_WINDOW_MS} from "@/lib/matchRecords";

export interface MatchForResult {
  TIME: string | Date;
  TEAM_ID_1: string;
  TEAM_ID_2: string;
  TEAM_ID_3: string;
  TEAM_ID_4: string;
}

/** The match's teams in the order they are seated. */
export function seatedTeamIds(match: MatchForResult): string[] {
  return [match.TEAM_ID_1, match.TEAM_ID_2, match.TEAM_ID_3, match.TEAM_ID_4];
}

/** Checks a submitted or corrected round against the match. Returns an error message, or null when the round is valid. */
export function validateResult(match: MatchForResult, scores: unknown, eastTeam: unknown, winner: unknown): string | null {
  if (Date.now() - new Date(match.TIME).getTime() >= ACTIVE_MATCH_WINDOW_MS) {
    return 'Match is too old to register results';
  }
  const matchTeamIds = seatedTeamIds(match);
  if (!scores || typeof scores !== 'object' || Array.isArray(scores)) {
    return 'scores must be an object';
  }
  const teamIds = Object.keys(scores);
  if (teamIds.length !== 4 || !matchTeamIds.every((teamId) => teamIds.includes(teamId))) {
    return "scores must contain exactly the match's four teams";
  }
  for (const value of Object.values(scores)) {
    const hand = Number(value);
    if (value === '' || value === null || !Number.isInteger(hand) || hand < 0 || hand % 2 !== 0) {
      return 'Every score must be an even, non-negative whole number';
    }
  }
  if (typeof eastTeam !== 'string' || !teamIds.includes(eastTeam)) {
    return "eastTeam must be one of the match's teams";
  }
  if (winner !== '' && !(typeof winner === 'string' && teamIds.includes(winner))) {
    return "winner must be one of the match's teams, or empty for no winner";
  }
  return null;
}
