import {GameRecord, MahjongStats, PlayerData} from "@/lib/statistics";

/** Values that can be shown over time in the score chart. */
export type ScoreMetric =
    "total" |
    "averageScore" |
    "form" |
    "standing" |
    "rating" |
    "winRate" |
    "gameWinRate" |
    "averagePlacement" |
    "stdDev";

export const SCORE_METRICS: ScoreMetric[] = [
    "total", "averageScore", "form", "standing", "rating", "winRate", "gameWinRate", "averagePlacement", "stdDev",
];

export interface ScoreMetricInfo {
    /** Lower is better, e.g. placements. The chart axis is turned upside down for these. */
    lowerIsBetter: boolean;
    format: (value: number) => string;
    /** A reference line, e.g. 0 points or the 1500 starting rating. */
    referenceLine?: number;
    /** Drawn as steps instead of a smooth line, for whole numbers such as positions. */
    step?: boolean;
}

/** Number of games in the rolling window of the form metric. */
export const FORM_GAMES = 10;
/** Averages are shown from this many games on; before that a single game swings them too much. */
export const MIN_GAMES_FOR_AVERAGES = 5;
const INITIAL_RATING = 1500;
const RATING_K = 32;

const integerFormat = new Intl.NumberFormat("sv-SE", {maximumFractionDigits: 0});
const decimalFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 1, maximumFractionDigits: 1});
const twoDecimalFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const percentFormat = new Intl.NumberFormat("sv-SE", {style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1});

export const SCORE_METRIC_INFO: { [metric in ScoreMetric]: ScoreMetricInfo } = {
    total: {lowerIsBetter: false, format: v => integerFormat.format(v), referenceLine: 0},
    averageScore: {lowerIsBetter: false, format: v => decimalFormat.format(v), referenceLine: 0},
    form: {lowerIsBetter: false, format: v => integerFormat.format(v), referenceLine: 0},
    standing: {lowerIsBetter: true, format: v => integerFormat.format(v), step: true},
    rating: {lowerIsBetter: false, format: v => integerFormat.format(v), referenceLine: INITIAL_RATING},
    winRate: {lowerIsBetter: false, format: v => percentFormat.format(v)},
    gameWinRate: {lowerIsBetter: false, format: v => percentFormat.format(v)},
    averagePlacement: {lowerIsBetter: true, format: v => twoDecimalFormat.format(v), referenceLine: 2.5},
    // Neither high nor low is better; the most swinging player is listed first.
    stdDev: {lowerIsBetter: false, format: v => integerFormat.format(v)},
};

/**
 * A value per game for a player, from the player's games so far. Before the first game there
 * is no value (null); after it, the value stays the same in games the player did not play.
 */
const cumulative = (
    data: PlayerData,
    numGames: number,
    valueOf: (playedSoFar: GameRecord[]) => number,
    minGames: number = 1,
): (number | null)[] => {
    const values: (number | null)[] = [];
    let played = 0;
    let current: number | null = null;
    for (let gameIndex = 0; gameIndex < numGames; gameIndex++) {
        if (played < data.gameHistory.length && data.gameHistory[played].gameIndex === gameIndex) {
            played++;
            if (played >= minGames) {
                current = valueOf(data.gameHistory.slice(0, played));
            }
        }
        values.push(current);
    }
    return values;
};

const sum = (records: GameRecord[], valueOf: (record: GameRecord) => number) =>
    records.reduce((total, record) => total + valueOf(record), 0);

/** Standard deviation of the scores of the games: how much a player's results swing. */
const standardDeviation = (records: GameRecord[]) => {
    const mean = sum(records, record => record.score) / records.length;
    return Math.sqrt(sum(records, record => Math.pow(record.score - mean, 2)) / records.length);
};

/**
 * Elo-style rating. Every game is treated as six head-to-head results between the four teams
 * (win, draw or loss on the game score). A team's rating is the average of its players' ratings,
 * and the change is applied to each player in the team as well as to the team itself.
 */
const computeRatings = (stats: MahjongStats): { [id: string]: (number | null)[] } => {
    const ratings: { [id: string]: number } = {};
    const history: { [id: string]: (number | null)[] } = {};
    const ratingOf = (id: string) => ratings[id] ?? INITIAL_RATING;

    for (const data of stats.playerDataList) {
        history[data.id] = [];
    }

    for (const result of stats.gameResults) {
        const teams = result.teams.map(team => {
            const data = stats.idToPlayerData[team.id];
            const members = data.playerIds.length > 0 ? data.playerIds : [team.id];
            const rating = members.reduce((total, id) => total + ratingOf(id), 0) / members.length;
            return {...team, members, rating};
        });
        const changes = teams.map(team => {
            let change = 0;
            for (const other of teams) {
                if (other === team) {
                    continue;
                }
                const expected = 1 / (1 + Math.pow(10, (other.rating - team.rating) / 400));
                const actual = team.score > other.score ? 1 : team.score === other.score ? 0.5 : 0;
                change += (RATING_K / (teams.length - 1)) * (actual - expected);
            }
            return change;
        });
        teams.forEach((team, index) => {
            const ids = new Set([team.id, ...team.members]);
            for (const id of ids) {
                ratings[id] = ratingOf(id) + changes[index];
            }
        });
        for (const data of stats.playerDataList) {
            history[data.id].push(data.id in ratings ? ratings[data.id] : null);
        }
    }
    return history;
};

/** Position in the standings (by total score) among the shown players after each game. */
const computeStandings = (stats: MahjongStats, players: PlayerData[]) => {
    const numGames = stats.labels.length;
    const standings: (number | null)[][] = players.map(() => []);
    for (let gameIndex = 0; gameIndex < numGames; gameIndex++) {
        const started = players.map(data => data.gameHistory.length > 0 && data.gameHistory[0].gameIndex <= gameIndex);
        players.forEach((data, index) => {
            if (!started[index]) {
                standings[index].push(null);
                return;
            }
            const score = data.scores[gameIndex];
            const ahead = players.filter((other, otherIndex) =>
                started[otherIndex] && other.scores[gameIndex] > score).length;
            standings[index].push(ahead + 1);
        });
    }
    return standings;
};

/** The values of the metric for each of the players, one value per game. */
export const computeScoreMetric = (
    stats: MahjongStats,
    players: PlayerData[],
    metric: ScoreMetric,
): (number | null)[][] => {
    const numGames = stats.labels.length;
    switch (metric) {
        case "total":
            return players.map(data => data.scores);
        case "averageScore":
            return players.map(data => cumulative(data, numGames,
                played => sum(played, record => record.score) / played.length, MIN_GAMES_FOR_AVERAGES));
        case "form":
            return players.map(data => cumulative(data, numGames,
                played => sum(played.slice(-FORM_GAMES), record => record.score)));
        case "standing":
            return computeStandings(stats, players);
        case "rating": {
            const ratings = computeRatings(stats);
            return players.map(data => ratings[data.id]);
        }
        case "winRate":
            return players.map(data => cumulative(data, numGames, played => {
                const rounds = sum(played, record => record.rounds);
                return rounds > 0 ? sum(played, record => record.wins) / rounds : 0;
            }, MIN_GAMES_FOR_AVERAGES));
        case "gameWinRate":
            return players.map(data => cumulative(data, numGames,
                played => played.filter(record => record.placement === 1).length / played.length,
                MIN_GAMES_FOR_AVERAGES));
        case "averagePlacement":
            return players.map(data => cumulative(data, numGames,
                played => sum(played, record => record.placement) / played.length, MIN_GAMES_FOR_AVERAGES));
        case "stdDev":
            return players.map(data => cumulative(data, numGames, standardDeviation, MIN_GAMES_FOR_AVERAGES));
    }
};
