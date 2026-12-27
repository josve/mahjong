import {isValidHand} from "@/lib/resultValidation";
import {Hand, IdToName} from "@/types/db";

/** What is filled in when a round is added or corrected. */
export interface RoundFormValues {
  /** Each team's hand as it is typed, by team id. */
  readonly scores: ReadonlyMap<string, string>;
  /** Empty until a team is chosen. */
  readonly eastTeam: string;
  /** Empty when nobody won, null until a choice is made. */
  readonly winner: string | null;
}

export const EMPTY_ROUND: RoundFormValues = {scores: new Map(), eastTeam: "", winner: null};

/** The values of a round that is already registered. */
export function toRoundFormValues(hands: readonly Hand[]): RoundFormValues {
  return {
    scores: new Map(hands.map((hand) => [hand.TEAM_ID, String(hand.HAND)])),
    eastTeam: hands.find((hand) => hand.WIND === "E")?.TEAM_ID ?? "",
    winner: hands.find((hand) => hand.IS_WINNER)?.TEAM_ID ?? "",
  };
}

/** The values as the API takes them. JSON can't hold a Map. */
export function toRequestValues(values: RoundFormValues) {
  return {...values, scores: Object.fromEntries(values.scores)};
}

export function isRoundComplete({scores, eastTeam, winner}: RoundFormValues, teamIdToName: IdToName): boolean {
  return Object.keys(teamIdToName).every((teamId) => isValidHand(scores.get(teamId)))
    && eastTeam !== ""
    && winner !== null;
}
