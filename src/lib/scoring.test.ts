import {describe, expect, it} from "vitest";
import {calculateRound, RoundInput} from "@/lib/scoring";

const scoresOf = (round: RoundInput) =>
    Object.fromEntries(calculateRound(round).map(({teamId, handScore}) => [teamId, handScore]));

const windsOf = (round: RoundInput) =>
    Object.fromEntries(calculateRound(round).map(({teamId, wind}) => [teamId, wind]));

describe("calculateRound", () => {
    const teamIds = ["a", "b", "c", "d"];
    const scores = {a: 40, b: 20, c: 10, d: 0};

    it("doubles every payment to and from east", () => {
        // East wins: (20 + 30 + 40) * 2
        expect(scoresOf({teamIds, scores, eastTeam: "a", winner: "a"})).toEqual({a: 180, b: -10, c: -60, d: -110});
    });

    it("only doubles the payments that involve east", () => {
        // a wins against east b: 20 * 2 + 30 + 40
        expect(scoresOf({teamIds, scores, eastTeam: "b", winner: "a"})).toEqual({a: 110, b: 20, c: -40, d: -90});
    });

    it("lets a winner with a smaller hand than another team pay nothing", () => {
        // c wins: 0 against a and b, 10 against d
        expect(scoresOf({teamIds, scores, eastTeam: "a", winner: "c"}).c).toBe(10);
    });

    it("settles all differences when nobody wins", () => {
        const result = scoresOf({teamIds, scores, eastTeam: "a", winner: ""});
        expect(result).toEqual({a: 180, b: -10, c: -60, d: -110});
        expect(Object.values(result).reduce((sum, score) => sum + score, 0)).toBe(0);
    });

    it("marks only the winner as winner", () => {
        const winners = (winner: string) => calculateRound({teamIds, scores, eastTeam: "a", winner})
            .filter((hand) => hand.isWinner).map((hand) => hand.teamId);
        expect(winners("c")).toEqual(["c"]);
        expect(winners("")).toEqual([]);
    });

    it("gives out the winds in seat order, starting from east", () => {
        expect(windsOf({teamIds, scores, eastTeam: "a", winner: ""})).toEqual({a: "E", b: "N", c: "W", d: "S"});
        expect(windsOf({teamIds, scores, eastTeam: "c", winner: ""})).toEqual({a: "W", b: "S", c: "E", d: "N"});
    });

    it("does not let the order the scores were entered in affect the winds", () => {
        const entered = {d: 0, b: 20, a: 40, c: 10};
        expect(windsOf({teamIds, scores: entered, eastTeam: "a", winner: ""})).toEqual({a: "E", b: "N", c: "W", d: "S"});
    });
});
