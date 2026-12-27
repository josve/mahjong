import type {LineSeriesOption, PieSeriesOption} from "echarts";
import {createTranslator} from "next-intl";
import {describe, expect, it} from "vitest";
import {countRounds, matchChartOptions} from "@/lib/matchChartOptions";
import {Hand} from "@/types/db";
import messages from "../../messages/sv.json";

const teams = ["a", "b", "c", "d"];
const winds = ["E", "N", "W", "S"];
const round = (ROUND: number, scores: number[], winner?: string) => scores.map((HAND_SCORE, index) => ({
    ROUND, HAND_SCORE, TEAM_ID: teams[index], WIND: winds[index], HAND: 20, IS_WINNER: teams[index] === winner,
}) as Hand);

const hands = [
    ...round(0, [0, 0, 0, 0]),
    ...round(1, [60, -20, -20, -20], "a"),
    ...round(2, [-40, 0, 20, 20]),
];
const data = {
    hands,
    teamIdToName: {a: "<Anna>", b: "Bo", c: "Cia", d: "Dan"},
    teamColors: {a: {color_red: 1, color_green: 2, color_blue: 3}},
};

function build(showPreviousRoundScore = false, chartData = data) {
    const t = createTranslator({locale: "sv", messages, namespace: "matchChart"});
    const options = matchChartOptions({data: chartData, showPreviousRoundScore, t} as Parameters<typeof matchChartOptions>[0]);
    const [pie, , ...lines] = options.series as [PieSeriesOption, LineSeriesOption, ...LineSeriesOption[]];
    const {formatter} = options.tooltip as {formatter: (points: object[]) => string};
    const tooltip = (dataIndex: number) => formatter([
        {seriesName: "Threshold", dataIndex, value: 500},
        {seriesName: "a", dataIndex, value: 560},
    ]).replace(/<span.*?<\/span>/g, "");
    return {pie, lines, tooltip, yAxis: options.yAxis as {min: (v: object) => number; max: (v: object) => number}};
}

describe("matchChartOptions", () => {
    it("draws each team's score, starting from 500", () => {
        const {lines} = build();
        expect(lines.map(({name}) => name)).toEqual(teams);
        expect(lines[0].data).toMatchObject([{value: 500}, {value: 560}, {value: 520}]);
        expect(lines[0].lineStyle?.color).toBe("rgb(1, 2, 3)");
        expect(lines[1].lineStyle?.color).toBe("black");
    });

    it("marks the rounds that the team won, or the point before them", () => {
        expect(build().lines[0].data).toMatchObject([{symbolSize: 0}, {symbolSize: 18}, {symbolSize: 0}]);
        expect(build(true).lines[0].data).toMatchObject([{symbolSize: 18}, {symbolSize: 0}, {symbolSize: 0}]);
    });

    it("counts wins and rounds without a winner", () => {
        expect(countRounds(hands)).toBe(2);
        expect(build().pie.data).toMatchObject([{name: "<Anna>", value: 1}, {name: "Ingen vinnare", value: 1}]);
    });

    it("tells what the round gave in the tooltip, with the name escaped", () => {
        expect(build().tooltip(0)).toBe("&lt;Anna&gt;: 560");
        expect(build().tooltip(1)).toBe("&lt;Anna&gt;: 560 (E 20p mahjong, +60)");
        expect(build().tooltip(2)).toBe("&lt;Anna&gt;: 560 (E 20p, -40)");
    });

    it("tells what the next round gave when the player has chosen that", () => {
        expect(build(true).tooltip(0)).toBe("&lt;Anna&gt;: 560 (E 20p mahjong, +60)");
        expect(build(true).tooltip(2)).toBe("&lt;Anna&gt;: 560");
    });

    it("shows a range of at least 1000 points, and always 0", () => {
        const {yAxis} = build();
        expect([yAxis.min({min: 440}), yAxis.max({min: 440, max: 560})]).toEqual([0, 1000]);
        expect([yAxis.min({min: -30}), yAxis.max({min: -30, max: 560})]).toEqual([-200, 800]);
        expect(yAxis.max({min: 100, max: 1210})).toBe(1400);
    });
});
