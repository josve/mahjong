/** The wind of each seat, counted from the east seat. */
const WIND_ORDER = ["E", "N", "W", "S"] as const;

export type Wind = typeof WIND_ORDER[number];

export interface RoundInput {
    /** Each team's hand, keyed by team id. The order of the keys decides the winds. */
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
function calculateHandScore({scores, eastTeam, winner}: RoundInput, teamId: string): number {
    let handScore = 0;
    for (const otherId of Object.keys(scores)) {
        if (otherId === teamId) {
            continue;
        }
        const multiplier = teamId === eastTeam || otherId === eastTeam ? 2 : 1;
        const difference = (scores[teamId] - scores[otherId]) * multiplier;
        handScore += teamId === winner ? Math.max(0, difference) : difference;
    }
    return handScore;
}

/** Calculates the score and wind of every team in a round. */
export function calculateRound(round: RoundInput): HandResult[] {
    const teamIds = Object.keys(round.scores);
    const eastIndex = teamIds.indexOf(round.eastTeam);

    return teamIds.map((teamId, index) => ({
        teamId,
        hand: round.scores[teamId],
        handScore: calculateHandScore(round, teamId),
        isWinner: teamId === round.winner,
        wind: WIND_ORDER[(index - eastIndex + 4) % 4],
    }));
}
