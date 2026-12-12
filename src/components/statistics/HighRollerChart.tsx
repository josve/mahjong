import React from "react";
import ReactEcharts from "echarts-for-react";
import {Typography} from "@mui/material";
import {HighRollerInfo, MahjongStats, PlayerData} from "@/lib/statistics";
import {escapeHtml, escapeRichText} from "@/lib/formatting";
import {useTranslations} from "next-intl";

interface HighRollerChartProps {
    stats: MahjongStats;
    readonly includeTeams: boolean;
}

const MIN_HAND = 100;
const MAX_HAND = 300;
const MIN_SIZE = 7;
const MAX_SIZE = 24;

/** Bigger hands get bigger circles; limit hands and above get the largest. */
const circleSize = (hand: number) => {
    const clamped = Math.min(Math.max(hand, MIN_HAND), MAX_HAND);
    return MIN_SIZE + ((clamped - MIN_HAND) / (MAX_HAND - MIN_HAND)) * (MAX_SIZE - MIN_SIZE);
};

const countFormat = new Intl.NumberFormat("sv-SE");
const monthFormat = new Intl.DateTimeFormat("sv-SE", {month: "short"});

/** Swedish time axis labels: the year at year boundaries, otherwise the month or the day. */
const formatTimeLabel = (value: number) => {
    const date = new Date(value);
    if (date.getMonth() === 0 && date.getDate() === 1) {
        return String(date.getFullYear());
    }
    if (date.getDate() === 1) {
        return monthFormat.format(date);
    }
    return `${date.getDate()}/${date.getMonth() + 1}`;
};

/** Some space before the first and after the last date, so the circles are not cut off. */
const padTimeRange = (range: { min: number, max: number }, side: "min" | "max") => {
    const padding = Math.max((range.max - range.min) * 0.02, 24 * 60 * 60 * 1000);
    return side === "min" ? range.min - padding : range.max + padding;
};

const HighRollerChart: React.FC<HighRollerChartProps> = ({
                                                             stats,
                                                             includeTeams
                                                         }) => {
    const t = useTranslations("statistics");

    // With teams shown, a player's team hands are shown on the team's own row instead.
    const visibleHighRollers = (data: PlayerData): HighRollerInfo[] =>
        data.highRollers.filter(highRoller => !includeTeams || !highRoller.isTeam || !data.isPlayer());

    // Most high rollers on top: the y axis of the chart is drawn from the bottom.
    const players = stats.getDataToShow(includeTeams)
        .map(data => ({data, highRollers: visibleHighRollers(data)}))
        .sort((a, b) => a.highRollers.length - b.highRollers.length);

    const dateOf = (highRoller: HighRollerInfo) => stats.labels[highRoller.gameIndex];

    const options = {
        title: {text: t("highRollerTitle"), left: "center", textStyle: {fontSize: 16}},
        tooltip: {
            trigger: "item",
            formatter: (params: { data: { name: string, date: string, hand: number, isTeam: boolean } }) => {
                const {name, date, hand, isTeam} = params.data;
                const text = t(isTeam ? "highRollerTeamTooltip" : "highRollerTooltip", {date, hand});
                return `<b>${escapeHtml(name)}</b><br/>${text}`;
            },
        },
        grid: {left: 8, right: 24, top: 56, bottom: 8, containLabel: true},
        xAxis: {
            type: "time",
            min: (range: { min: number, max: number }) => padTimeRange(range, "min"),
            max: (range: { min: number, max: number }) => padTimeRange(range, "max"),
            axisLabel: {color: "#777", hideOverlap: true, formatter: formatTimeLabel},
            splitLine: {show: true, lineStyle: {color: "#eee"}},
        },
        yAxis: {
            type: "category",
            data: players.map(({data}) => data.name),
            axisTick: {show: false},
            axisLine: {show: false},
            splitLine: {show: true, lineStyle: {color: "#f2f2f2"}},
            axisLabel: {
                fontSize: 13,
                // Name in the player's colour, followed by the number of high rollers.
                formatter: (name: string, index: number) =>
                    `{p${index}|${escapeRichText(name)}} {count|${countFormat.format(players[index].highRollers.length)}}`,
                rich: {
                    ...Object.fromEntries(players.map(({data}, index) =>
                        [`p${index}`, {color: data.color, fontSize: 13, fontWeight: "bold"}])),
                    count: {color: "#888", fontSize: 12},
                },
            },
        },
        series: players.map(({data, highRollers}, index) => ({
            name: data.name,
            type: "scatter",
            data: highRollers.map(highRoller => ({
                value: [dateOf(highRoller), index],
                name: data.name,
                date: dateOf(highRoller),
                hand: highRoller.hand,
                isTeam: highRoller.isTeam,
                symbolSize: circleSize(highRoller.hand),
                // Hands played in a team are drawn as rings.
                itemStyle: highRoller.isTeam ?
                    {color: "#fff", borderColor: data.color, borderWidth: 2} :
                    {color: data.color, opacity: 0.75},
            })),
            emphasis: {scale: 1.4, itemStyle: {opacity: 1}},
        })),
    };

    return (
        <div>
            <ReactEcharts
                option={options}
                notMerge={true}
                style={{height: `${Math.max(240, players.length * 52 + 72)}px`}}
            />
            <Typography variant="body2" sx={{fontStyle: "italic", color: "text.secondary", pt: 1}}>
                {t("highRollerTeamNote")}
            </Typography>
        </div>
    );
};

export default HighRollerChart;
