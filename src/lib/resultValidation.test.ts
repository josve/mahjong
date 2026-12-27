import {describe, expect, it} from "vitest";
import {ACTIVE_MATCH_WINDOW_MS} from "@/lib/matchRecords";
import {validateResult} from "@/lib/resultValidation";

const match = {TIME: new Date(), TEAM_ID_1: "a", TEAM_ID_2: "b", TEAM_ID_3: "c", TEAM_ID_4: "d"};
const scores = {a: "40", b: 20, c: 0, d: "0"};

describe("validateResult", () => {
    it("accepts a valid round, with and without a winner", () => {
        expect(validateResult(match, scores, "a", "b")).toBeNull();
        expect(validateResult(match, scores, "a", "")).toBeNull();
    });

    it("rejects a match that is too old", () => {
        const oldMatch = {...match, TIME: new Date(Date.now() - ACTIVE_MATCH_WINDOW_MS)};
        expect(validateResult(oldMatch, scores, "a", "b")).toMatch(/too old/);
    });

    it.each([
        ["missing", undefined],
        ["a list", [40, 20, 0, 0]],
        ["short of a team", {a: 40, b: 20, c: 0}],
        ["for another team", {a: 40, b: 20, c: 0, x: 0}],
    ])("rejects scores that are %s", (_name, invalid) => {
        expect(validateResult(match, invalid, "a", "b")).toMatch(/^scores must/);
    });

    it.each(["", null, "abc", 3, -2, 2.5])("rejects the score %j", (value) => {
        expect(validateResult(match, {...scores, a: value}, "a", "b")).toMatch(/^Every score/);
    });

    it("rejects an unknown east team or winner", () => {
        expect(validateResult(match, scores, "", "b")).toMatch(/^eastTeam/);
        expect(validateResult(match, scores, "a", "-1")).toMatch(/^winner/);
    });
});
