import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {mayEdit} from "@/lib/login";

const auth = vi.hoisted(() => vi.fn());
vi.mock("@/auth", () => ({auth}));

describe("mayEdit", () => {
    beforeEach(() => auth.mockReset());
    afterEach(() => vi.unstubAllEnvs());

    it("allows everyone when login is not required", async () => {
        vi.stubEnv("REQUIRE_LOGIN", "");
        auth.mockResolvedValue(null);
        expect(await mayEdit()).toBe(true);
    });

    it.each([
        ["nobody is logged in", null, false],
        ["the session has no user", {expires: ""}, false],
        ["a user is logged in", {expires: "", user: {name: "Anna"}}, true],
    ])("with login required, when %s", async (_case, session, expected) => {
        vi.stubEnv("REQUIRE_LOGIN", "1");
        auth.mockResolvedValue(session);
        expect(await mayEdit()).toBe(expected);
    });
});
