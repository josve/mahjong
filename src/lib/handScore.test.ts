import {describe, expect, it} from "vitest";
import {calculateHand, Combo, ComboId, EMPTY_HAND, HandInput} from "@/lib/handScore";

const open = (...names: ComboId[]): Combo[] => names.map((name) => ({name, isHidden: false}));
const hidden = (...names: ComboId[]): Combo[] => names.map((name) => ({name, isHidden: true}));
const total = (hand: Partial<HandInput>) => calculateHand({...EMPTY_HAND, ...hand}).total;
const incomplete = open("none", "none", "none", "noPair");

describe("calculateHand", () => {
    it("gives an empty hand nothing", () => {
        expect(calculateHand(EMPTY_HAND)).toMatchObject({isMahjong: false, total: 0, mahjongPoints: [], multipliers: []});
    });

    it("gives 4 points for each flower", () => {
        expect(total({flowers: 3})).toBe(12);
    });

    it.each<[ComboId, number, number]>([
        ["chow", 0, 0],
        ["pungLow", 2, 4],
        ["pungHigh", 4, 8],
        ["pungOtherWind", 4, 8],
        ["kongLow", 8, 16],
        ["kongHigh", 16, 32],
        ["kongOtherWind", 16, 32],
        // Doubled once more, for the dragons or the own wind.
        ["pungDragons", 8, 16],
        ["pungOwnWind", 8, 16],
        ["kongDragons", 32, 64],
        ["kongOwnWind", 32, 64],
    ])("gives %s %i points open and %i hidden", (name, openPoints, hiddenPoints) => {
        expect(total({combos: [...open(name), ...incomplete]})).toBe(openPoints);
        expect(total({combos: [...hidden(name), ...incomplete]})).toBe(hiddenPoints);
    });

    it("gives a hidden pair the same points as an open one", () => {
        expect(total({combos: [...open("none", "none", "none", "none"), ...open("pairDragons")]})).toBe(2);
        expect(total({combos: [...open("none", "none", "none", "none"), ...hidden("pairDragons")]})).toBe(2);
    });

    it("doubles for each set of dragons and own wind, and for three hidden sets", () => {
        expect(total({combos: open("pungDragons", "pungDragons", "pungOwnWind", "none", "noPair")})).toBe(12 * 8);
        expect(total({combos: [...hidden("pungLow", "pungLow", "pungLow"), ...open("none", "noPair")]})).toBe(12 * 2);
    });

    it("gives a complete hand 10 points, doubled without chows", () => {
        expect(total({combos: open("chow", "pungLow", "pungLow", "pungLow", "otherPair")})).toBe(16);
        expect(total({combos: open("pungLow", "pungLow", "pungLow", "pungLow", "otherPair")})).toBe(18 * 2);
    });

    it("gives 10 points more for a complete hand without points", () => {
        const combos = open("chow", "chow", "chow", "chow", "otherPair");
        expect(total({combos})).toBe(20);
        expect(total({combos, isSelfTouch: true})).toBe(22);
        expect(total({combos, isFullChow: true})).toBe(40);
        expect(total({combos, isHalfFlush: true})).toBe(40);
        expect(total({combos, isFullFlush: true})).toBe(160);
    });

    it("gives a hidden hand 2 points on a discarded tile, and doubles it on a self-drawn one", () => {
        const combos = hidden("chow", "chow", "chow", "chow", "otherPair");
        expect(total({combos})).toBe(10 + 10 + 2);
        expect(total({combos, isSelfTouch: true})).toBe((10 + 10 + 2) * 2);
    });

    it("counts a hand with an open pair as hidden only for the 2 points", () => {
        const combos = [...hidden("chow", "chow", "chow", "chow"), ...open("otherPair")];
        expect(total({combos})).toBe(22);
        expect(total({combos, isSelfTouch: true})).toBe(22);
    });

    it("ignores the choices for a complete hand until it is complete", () => {
        expect(total({combos: open("chow", "chow", "chow", "none", "otherPair"), isSelfTouch: true, isFullChow: true, isFullFlush: true})).toBe(0);
    });

    it("counts the full chow only with three chows", () => {
        expect(total({combos: open("chow", "chow", "pungLow", "pungLow", "otherPair"), isFullChow: true})).toBe(14);
    });
});
