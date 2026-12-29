import React from "react";
import ReactEcharts from "echarts-for-react";
import {Box, Typography} from "@mui/material";
import {ComebackInfo, MahjongStats, PlayerData} from "@/lib/statistics";
import {escapeHtml, escapeRichText} from "@/lib/formatting";
import {useTranslations} from "next-intl";

interface ComebackChartProps {
    stats: MahjongStats;
    readonly includeTeams: boolean;
}

const TOP_COUNT = 5;
const MIN_SIZE = 7;
const MAX_SIZE = 26;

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

const ComebackChart: React.FC<ComebackChartProps> = ({stats, includeTeams}) => {
    const t = useTranslations("statistics.comeback");

    // With teams shown, a player's team comebacks are shown on the team's own row instead.
    const visibleComebacks = (data: PlayerData): ComebackInfo[] =>
        data.comebackGames.filter(comeback => !includeTeams || !comeback.isTeam || !data.isPlayer());

    // Most comebacks on top: the y axis of the chart is drawn from the bottom.
    const players = stats.getDataToShow(includeTeams)
        .map(data => ({data, comebacks: visibleComebacks(data)}))
        .filter(({comebacks}) => comebacks.length > 0)
        .sort((a, b) => a.comebacks.length - b.comebacks.length);

    const dateOf = (comeback: ComebackInfo) => stats.labels[comeback.gameIndex];

    const biggest = players
        .flatMap(({data, comebacks}) => comebacks.map(comeback => ({data, comeback})))
        .sort((a, b) => b.comeback.deficit - a.comeback.deficit)
        .slice(0, TOP_COUNT);

    // Circle area follows the deficit.
    const maxDeficit = Math.max(1, ...players.flatMap(({comebacks}) => comebacks.map(c => c.deficit)));
    const circleSize = (deficit: number) => MIN_SIZE + Math.sqrt(deficit / maxDeficit) * (MAX_SIZE - MIN_SIZE);

    const options = {
        title: {text: t("timelineTitle"), left: "center", textStyle: {fontSize: 16}},
        tooltip: {
            trigger: "item",
            formatter: (params: { data: { name: string, date: string, deficit: number, isTeam: boolean } }) => {
                const {name, date, deficit, isTeam} = params.data;
                const text = t(isTeam ? "teamTooltip" : "tooltip", {date, deficit: countFormat.format(deficit)});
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
                // Name in the player's colour, followed by the number of comebacks.
                formatter: (name: string, index: number) =>
                    `{p${index}|${escapeRichText(name)}} {count|${countFormat.format(players[index].comebacks.length)}}`,
                rich: {
                    ...Object.fromEntries(players.map(({data}, index) =>
                        [`p${index}`, {color: data.color, fontSize: 13, fontWeight: "bold"}])),
                    count: {color: "#888", fontSize: 12},
                },
            },
        },
        series: players.map(({data, comebacks}, index) => ({
            name: data.name,
            type: "scatter",
            data: comebacks.map(comeback => ({
                value: [dateOf(comeback), index],
                name: data.name,
                date: dateOf(comeback),
                deficit: comeback.deficit,
                isTeam: comeback.isTeam,
                symbolSize: circleSize(comeback.deficit),
                // Comebacks made in a team are drawn as rings.
                itemStyle: comeback.isTeam ?
                    {color: "#fff", borderColor: data.color, borderWidth: 2} :
                    {color: data.color, opacity: 0.75},
            })),
            emphasis: {scale: 1.4, itemStyle: {opacity: 1}},
        })),
    };

    return (
        <Box sx={{pt: 1}}>
            <Box sx={{mb: 2, px: 2, py: 1.5, bgcolor: "#f5f5f5", borderRadius: 2, color: "#555", lineHeight: 1.5}}>
                <strong>{t("title")}</strong> — {t("description")}
            </Box>

            {players.length === 0 && (
                <Typography sx={{fontStyle: "italic"}}>{t("none")}</Typography>
            )}

            {biggest.length > 0 && (
                <Box sx={{mb: 3, p: 2, bgcolor: "#e3f2fd", borderRadius: 2, border: "1px solid #90caf9"}}>
                    <Typography variant="subtitle1" sx={{fontWeight: "bold", mb: 1}}>{t("biggest")}</Typography>
                    <Box component="ol" sx={{m: 0, pl: 3}}>
                        {biggest.map(({data, comeback}, index) => (
                            <Box component="li" key={`${data.id}-${comeback.gameIndex}`}
                                 sx={{fontSize: index === 0 ? "1.15em" : "1em", py: 0.25}}>
                                <Box component="strong" sx={{color: data.color}}>{data.name}</Box>
                                {" — "}{t("biggestDescription", {deficit: countFormat.format(comeback.deficit)})}
                                <Box component="span" sx={{color: "text.secondary", ml: 1, fontSize: "0.9em"}}>
                                    {dateOf(comeback)}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Box>
            )}

            {players.length > 0 && (
                <>
                    <ReactEcharts
                        option={options}
                        notMerge={true}
                        style={{height: `${Math.max(200, players.length * 52 + 72)}px`}}
                    />
                    <Typography variant="body2" sx={{fontStyle: "italic", color: "text.secondary", pt: 1}}>
                        {t("footnote")}
                    </Typography>
                </>
            )}
        </Box>
    );
};

export default ComebackChart;
