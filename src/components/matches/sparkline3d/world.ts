import {Vec3} from "@/components/matches/sparkline3d/scene";

/** One team's score line, as used by all sparkline variants. */
export interface TeamLine {
    readonly teamId: string;
    readonly name: string;
    readonly color: string;
    /** Score after every played round, starting with the starting score. */
    readonly history: number[];
    readonly score: number;
}

export interface Chart3DProps {
    /** Teams sorted by final score, leader first. */
    readonly teams: readonly TeamLine[];
    readonly startingScore: number;
    readonly label: string;
}

/**
 * Maps rounds, scores and teams onto the 3D world. Teams get one lane each along z: the leader at
 * the back, where its (highest) line is seen above the others, and the last team in front.
 */
export function createWorld(teams: readonly TeamLine[]) {
    const steps = teams[0].history.length - 1;
    const all = teams.flatMap(team => team.history);
    const min = Math.min(...all);
    const max = Math.max(...all);
    const lanes = teams.length;

    const x = (round: number) => -1 + (2 * round) / Math.max(1, steps);
    const y = (score: number) => 0.06 + ((score - min) / Math.max(1, max - min)) * 0.74;
    const z = (teamIndex: number) => lanes <= 1 ? 0 : 0.5 - (teamIndex / (lanes - 1)) * 1.0;

    /** The team's line, cut off after `progress` (0..1) of the rounds so it can be drawn in. */
    const line = (teamIndex: number, progress = 1): Vec3[] => {
        const history = teams[teamIndex].history;
        const end = progress * steps;
        const result: Vec3[] = [];
        for (let round = 0; round <= steps && round <= end; round++) {
            result.push({x: x(round), y: y(history[round]), z: z(teamIndex)});
        }
        const whole = Math.floor(end);
        if (whole < end && whole + 1 <= steps) {
            const fraction = end - whole;
            const score = history[whole] + (history[whole + 1] - history[whole]) * fraction;
            result.push({x: x(whole + fraction), y: y(score), z: z(teamIndex)});
        }
        return result;
    };

    return {steps, min, max, x, y, z, line, laneGap: lanes <= 1 ? 1 : 1.0 / (lanes - 1)};
}
