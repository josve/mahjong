import {afterAll, beforeAll, describe, expect, it} from "vitest";
import {toDateTimeInput} from "@/lib/formatting";

describe("toDateTimeInput", () => {
    const originalTimeZone = process.env.TZ;
    beforeAll(() => {
        process.env.TZ = "Europe/Stockholm";
    });
    afterAll(() => {
        if (originalTimeZone === undefined) {
            delete process.env.TZ;
        } else {
            process.env.TZ = originalTimeZone;
        }
    });

    it.each([
        ["winter", "2027-01-27T18:00:00.000Z", "2027-01-27T19:00"],
        ["summer", "2027-07-27T17:00:00.000Z", "2027-07-27T19:00"],
    ])("shows local time in %s and reads back as the same time", (_season, time, value) => {
        expect(toDateTimeInput(time)).toBe(value);
        expect(new Date(value).toISOString()).toBe(time);
    });
});
