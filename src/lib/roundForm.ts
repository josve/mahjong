import {isValidHand} from "@/lib/resultValidation";
import {Hand, IdToName} from "@/types/db";

/** What is filled in when a round is added or corrected. */
export interface RoundFormValues {
  /** Each team's hand as it is typed, keyed by team id. Missing until something is typed. */
  readonly scores: { readonly [teamId: string]: string | undefined };
  /** Empty until a team is chosen. */
  readonly eastTeam: string;
  /** Empty when nobody won, null until a choice is made. */
  readonly winner: string | null;
}

export const EMPTY_ROUND: RoundFormValues = {scores: {}, eastTeam: "", winner: null};

/** The values of a round that is already registered. */
export function toRoundFormValues(hands: readonly Hand[]): RoundFormValues {
  return {
    scores: Object.fromEntries(hands.map((hand) => [hand.TEAM_ID, String(hand.HAND)])),
    eastTeam: hands.find((hand) => hand.WIND === "E")?.TEAM_ID ?? "",
    winner: hands.find((hand) => hand.IS_WINNER)?.TEAM_ID ?? "",
  };
}

export function isRoundComplete({scores, eastTeam, winner}: RoundFormValues, teamIdToName: IdToName): boolean {
  return Object.keys(teamIdToName).every((teamId) => isValidHand(scores[teamId]))
    && eastTeam !== ""
    && winner !== null;
}
