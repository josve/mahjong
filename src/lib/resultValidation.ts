import {isActiveMatch, seatedTeamIds} from "@/lib/gameRules";

export interface MatchForResult {
  TIME: string | Date;
  TEAM_ID_1: string;
  TEAM_ID_2: string;
  TEAM_ID_3: string;
  TEAM_ID_4: string;
}

/** Whether a hand, as text from a form or as a number, is one that a team can have. */
export function isValidHand(value: unknown): boolean {
  const hand = Number(value);
  return value !== '' && value !== null && Number.isInteger(hand) && hand >= 0 && hand % 2 === 0;
}

/** Checks a submitted or corrected round against the match. Returns an error message, or null when the round is valid. */
export function validateResult(match: MatchForResult, scores: unknown, eastTeam: unknown, winner: unknown): string | null {
  if (!isActiveMatch(match)) {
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
    if (!isValidHand(value)) {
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
