import {describe, expect, it} from "vitest";
import {generateICS} from "@/lib/ics";

describe("generateICS", () => {
    it("writes the start and end in UTC", () => {
        const lines = generateICS({
            title: "Mahjong",
            start: new Date("2027-07-27T19:00:00+02:00"),
            end: new Date("2027-07-27T23:00:00+02:00"),
        }).split("\r\n");

        expect(lines).toContain("DTSTART:20270727T170000Z");
        expect(lines).toContain("DTEND:20270727T210000Z");
    });
});
