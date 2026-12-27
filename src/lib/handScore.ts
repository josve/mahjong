import type messages from "../../messages/sv.json";

/** A combination, named by its key in scoreCalculator.combos in messages/sv.json. */
export type ComboId = keyof typeof messages.scoreCalculator.combos;

export interface Combo {
  readonly name: ComboId;
  readonly isHidden: boolean;
}

/** What is filled in in the score calculator. */
export interface HandInput {
  readonly flowers: number;
  /** Four sets and a pair, in that order. */
  readonly combos: readonly Combo[];
  readonly isSelfTouch: boolean;
  readonly isFullChow: boolean;
  readonly isHalfFlush: boolean;
  readonly isFullFlush: boolean;
}

/** One line of the calculation, named by its key in scoreCalculator in messages/sv.json. */
export interface ScoreLine {
  readonly text: "mahjong" | "selfTouch" | "noScoreMahjong" | "almostSelfTouch"
    | "noChows" | "fullChow" | "fullFlush" | "halfFlush" | "allHidden" | "dragons" | "ownWind" | "threeHidden";
  readonly value: number;
  /** Set when the line is shown but left out of the total. */
  readonly isNotCounted?: boolean;
}

export interface HandScore {
  /** Whether the hand is complete: four sets and a pair. */
  readonly isMahjong: boolean;
  readonly flowerPoints: number;
  /** The points of each combination, in the order of the input. */
  readonly comboPoints: readonly number[];
  /** Points that only a complete hand gets. */
  readonly mahjongPoints: readonly ScoreLine[];
  /** Multipliers that only a complete hand gets. */
  readonly mahjongMultipliers: readonly ScoreLine[];
  /** Multipliers that every hand can get. */
  readonly multipliers: readonly ScoreLine[];
  /** Not capped at the limit hand. */
  readonly total: number;
}

export const EMPTY_HAND: HandInput = {
  flowers: 0,
  combos: [
    {name: "none", isHidden: false},
    {name: "none", isHidden: false},
    {name: "none", isHidden: false},
    {name: "none", isHidden: false},
    {name: "noPair", isHidden: false},
  ],
  isSelfTouch: false,
  isFullChow: false,
  isHalfFlush: false,
  isFullFlush: false,
};

/** The points of an open combination. */
const COMBO_POINTS: ReadonlyMap<ComboId, number> = new Map([
  ["pungLow", 2], ["pungHigh", 4], ["pungOtherWind", 4], ["pungOwnWind", 4], ["pungDragons", 4],
  ["kongLow", 8], ["kongHigh", 16], ["kongOtherWind", 16], ["kongOwnWind", 16], ["kongDragons", 16],
  ["pairDragons", 2], ["pairOwnWind", 2],
]);

export function isEmptyCombo({name}: Combo): boolean {
  return name === "none" || name === "noPair";
}

function isPungOrKong({name}: Combo): boolean {
  return name.startsWith("pung") || name.startsWith("kong");
}

function pointsForCombo(combo: Combo): number {
  const points = COMBO_POINTS.get(combo.name) ?? 0;
  // A hidden pair gives no more than an open one.
  return combo.isHidden && isPungOrKong(combo) ? points * 2 : points;
}

/** Keeps the lines whose condition holds. */
function applying(lines: readonly (readonly [applies: boolean, line: ScoreLine])[]): ScoreLine[] {
  return lines.filter(([applies]) => applies).map(([, line]) => line);
}

/** Calculates what a hand is worth, with every line that the calculator shows. */
export function calculateHand({flowers, combos, isSelfTouch, isFullChow, isHalfFlush, isFullFlush}: HandInput): HandScore {
  const count = (...names: ComboId[]) => combos.filter(({name}) => names.includes(name)).length;
  const isMahjong = !combos.some(isEmptyCombo);
  const flowerPoints = flowers * 4;
  const comboPoints = combos.map(pointsForCombo);

  const dragons = count("pungDragons", "kongDragons");
  const ownWinds = count("pungOwnWind", "kongOwnWind");
  const hiddenSets = combos.filter((combo) => combo.isHidden && isPungOrKong(combo)).length;

  const mahjongPoints = isMahjong ? applying([
    [true, {text: "mahjong", value: 10}],
    [isSelfTouch, {text: "selfTouch", value: 2}],
    [comboPoints.every((points) => points === 0), {text: "noScoreMahjong", value: 10}],
    [!isSelfTouch && combos.slice(0, 4).every(({isHidden}) => isHidden), {text: "almostSelfTouch", value: 2, isNotCounted: true}],
  ]) : [];
  const mahjongMultipliers = isMahjong ? applying([
    [count("chow") === 0, {text: "noChows", value: 2}],
    [isFullChow && count("chow") >= 3, {text: "fullChow", value: 2}],
    [isFullFlush, {text: "fullFlush", value: 8}],
    [isHalfFlush, {text: "halfFlush", value: 2}],
    [combos.every(({isHidden}) => isHidden), {text: "allHidden", value: 2, isNotCounted: true}],
  ]) : [];
  const multipliers = applying([
    [dragons > 0, {text: "dragons", value: 2 ** dragons}],
    [ownWinds > 0, {text: "ownWind", value: 2 ** ownWinds}],
    [hiddenSets >= 3, {text: "threeHidden", value: 2}],
  ]);

  const points = [
    flowerPoints,
    ...comboPoints,
    ...mahjongPoints.filter((line) => !line.isNotCounted).map(({value}) => value),
  ].reduce((sum, value) => sum + value, 0);
  const total = [...mahjongMultipliers, ...multipliers]
    .filter((line) => !line.isNotCounted)
    .reduce((product, {value}) => product * value, points);

  return {isMahjong, flowerPoints, comboPoints, mahjongPoints, mahjongMultipliers, multipliers, total};
}
