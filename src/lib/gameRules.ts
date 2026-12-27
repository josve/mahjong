import {Match} from "@/types/db";

/** What every team starts a match with. The hands only record what is won and lost after that. */
export const STARTING_SCORE = 500;

/** The highest hand possible. */
export const LIMIT_HAND = 300;

/** For how long after its start a match counts as active, and its results can be added and corrected. */
export const ACTIVE_MATCH_WINDOW_MS = 24 * 60 * 60 * 1000;

export function isActiveMatch(match: {readonly TIME: Date | string}): boolean {
    return Date.now() - new Date(match.TIME).getTime() < ACTIVE_MATCH_WINDOW_MS;
}

/** The match's teams in the order they are seated. */
export function seatedTeamIds(
    match: Readonly<Pick<Match, "TEAM_ID_1" | "TEAM_ID_2" | "TEAM_ID_3" | "TEAM_ID_4">>
): string[] {
    return [match.TEAM_ID_1, match.TEAM_ID_2, match.TEAM_ID_3, match.TEAM_ID_4];
}
