import {PlayerData} from "@/lib/statistics";

/** The colours of the C64 that are used on the page. */
export const C64 = {
    black: "#000000",
    white: "#ffffff",
    red: "#813338",
    cyan: "#75cec8",
    purple: "#8e3c97",
    green: "#56ac4d",
    blue: "#2e2c9b",
    yellow: "#edf171",
    orange: "#8e5029",
    lightRed: "#c46c71",
    darkGrey: "#4a4a4a",
    grey: "#7b7b7b",
    lightGreen: "#a9ff9f",
    lightBlue: "#706deb",
    lightGrey: "#b2b2b2",
};

/** Colours that are readable on black. There are at least as many as the players shown at once. */
const PLAYER_COLORS = [
    C64.lightRed, C64.lightBlue, C64.green, C64.yellow, C64.purple, C64.cyan,
    C64.orange, C64.lightGreen, C64.lightGrey, C64.white, C64.grey,
];

const parse = (color: string) => color.startsWith("#") ?
    [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) :
    (color.match(/[\d.]+/g) ?? ["128", "128", "128"]).slice(0, 3).map(Number);

const distance = (a: string, b: string) => {
    const other = parse(b);
    return parse(a).reduce((sum, value, i) => sum + (value - other[i]) ** 2, 0);
};

/** Gives every player the C64 colour closest to their own that is not already taken. */
export const assignColors = (players: PlayerData[]): { [id: string]: string } => {
    const result: { [id: string]: string } = {};
    let free = [...PLAYER_COLORS];
    // Players before teams, so that showing the teams changes as few colours as possible.
    for (const player of [...players].sort((a, b) => Number(b.isPlayer()) - Number(a.isPlayer()))) {
        const closest = free.reduce((best, color) =>
            distance(color, player.color) < distance(best, player.color) ? color : best);
        result[player.id] = closest;
        free = free.filter(color => color !== closest);
        if (free.length === 0) {
            free = [...PLAYER_COLORS];
        }
    }
    return result;
};
