import {describe, expect, it} from "vitest";
import {EMPTY_ROUND, isRoundComplete, toRequestValues, toRoundFormValues} from "@/lib/roundForm";
import {Hand} from "@/types/db";

const teams = {a: "Anna", b: "Bo", c: "Cia", d: "Dan"};
const scores = {a: "20", b: "0", c: "4", d: "300"};
const complete = {scores: new Map(Object.entries(scores)), eastTeam: "a", winner: "a"};

describe("isRoundComplete", () => {
    it("accepts a filled in round, also without a winner", () => {
        expect(isRoundComplete(complete, teams)).toBe(true);
        expect(isRoundComplete({...complete, winner: ""}, teams)).toBe(true);
    });

    it.each([
        ["nothing filled in", EMPTY_ROUND],
        ["a missing score", {...complete, scores: new Map([["a", "20"], ["b", "0"], ["c", "4"]])}],
        ["an empty score", {...complete, scores: new Map(complete.scores).set("d", "")}],
        ["an odd score", {...complete, scores: new Map(complete.scores).set("d", "3")}],
        ["a negative score", {...complete, scores: new Map(complete.scores).set("d", "-2")}],
        ["no east", {...complete, eastTeam: ""}],
        ["no choice of winner", {...complete, winner: null}],
    ])("rejects %s", (_case, values) => {
        expect(isRoundComplete(values, teams)).toBe(false);
    });
});

describe("toRequestValues", () => {
    it("keeps the scores when sent as JSON", () => {
        expect(JSON.parse(JSON.stringify(toRequestValues(complete)))).toEqual({scores, eastTeam: "a", winner: "a"});
    });
});

describe("toRoundFormValues", () => {
    const hand = (TEAM_ID: string, HAND: number, WIND: string, IS_WINNER = false) => ({TEAM_ID, HAND, WIND, IS_WINNER}) as Hand;

    it("fills in a registered round, with a hand of 0 as 0", () => {
        const hands = [hand("a", 20, "S"), hand("b", 0, "E"), hand("c", 4, "N"), hand("d", 300, "W", true)];
        expect(toRoundFormValues(hands)).toEqual({scores: complete.scores, eastTeam: "b", winner: "d"});
        expect(toRoundFormValues(hands.slice(0, 3)).winner).toBe("");
    });
});
