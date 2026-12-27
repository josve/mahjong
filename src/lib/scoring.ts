/** The winds in the order the teams are seated in the match (TEAM_ID_1 to TEAM_ID_4), from east. */
const WIND_ORDER = ["E", "N", "W", "S"] as const;

export type Wind = typeof WIND_ORDER[number];

export interface RoundInput {
    /** The match's teams in seat order (TEAM_ID_1 to TEAM_ID_4), which decides the winds. */
    readonly teamIds: readonly string[];
    /** Each team's hand, keyed by team id. */
    readonly scores: { readonly [teamId: string]: number };
    readonly eastTeam: string;
    /** The id of the winning team, or an empty string when nobody won. */
    readonly winner: string;
}

export interface HandResult {
    readonly teamId: string;
    readonly hand: number;
    readonly handScore: number;
    readonly isWinner: boolean;
    readonly wind: Wind;
}

/**
 * What a team gains or loses in a round: the difference between its hand and each of the
 * other hands, doubled when either of the two teams is east. The winner never pays, so for
 * the winner a negative difference counts as 0.
 */
function calculateHandScore({teamIds, scores, eastTeam, winner}: RoundInput, teamId: string): number {
    let handScore = 0;
    for (const otherId of teamIds) {
        if (otherId === teamId) {
            continue;
        }
        const multiplier = teamId === eastTeam || otherId === eastTeam ? 2 : 1;
        const difference = (scores[teamId] - scores[otherId]) * multiplier;
        handScore += teamId === winner ? Math.max(0, difference) : difference;
    }
    return handScore;
}

/** Calculates the score and wind of every team in a round, in seat order. */
export function calculateRound(round: RoundInput): HandResult[] {
    const eastIndex = round.teamIds.indexOf(round.eastTeam);

    return round.teamIds.map((teamId, index) => ({
        teamId,
        hand: round.scores[teamId],
        handScore: calculateHandScore(round, teamId),
        isWinner: teamId === round.winner,
        wind: WIND_ORDER[(index - eastIndex + 4) % 4],
    }));
}
