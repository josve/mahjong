import ReactEcharts from "echarts-for-react";
import React, {useState} from "react";
import {Box, FormControlLabel, Switch, ToggleButton, ToggleButtonGroup, Typography} from "@mui/material";
import {MahjongStats, PlayerData} from "@/lib/statistics";
import {escapeHtml, escapeRichText} from "@/lib/formatting";
import {useTranslations} from "next-intl";

interface BoxPlotProps {
    readonly stats: MahjongStats;
    readonly includeTeams: boolean;
}

type ValueKind = "hands" | "scores";

interface Distribution {
    data: PlayerData;
    count: number;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
    mean: number;
    /** Whisker ends: the most extreme values within 1.5 IQR of the box. */
    low: number;
    high: number;
    /** Values outside the whiskers, as [value, number of times]. */
    outliers: [number, number][];
}

const numberFormat = new Intl.NumberFormat("sv-SE", {maximumFractionDigits: 1});

/** Quantile with linear interpolation of a sorted array. */
const quantile = (sorted: number[], q: number) => {
    const position = (sorted.length - 1) * q;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
};

const distribution = (data: PlayerData, values: number[]): Distribution | undefined => {
    if (values.length === 0) {
        return undefined;
    }
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowLimit = q1 - 1.5 * iqr;
    const highLimit = q3 + 1.5 * iqr;
    const inside = sorted.filter(value => value >= lowLimit && value <= highLimit);

    const outlierCounts = new Map<number, number>();
    for (const value of sorted) {
        if (value < lowLimit || value > highLimit) {
            outlierCounts.set(value, (outlierCounts.get(value) ?? 0) + 1);
        }
    }

    return {
        data,
        count: sorted.length,
        min: sorted[0],
        q1,
        median: quantile(sorted, 0.5),
        q3,
        max: sorted[sorted.length - 1],
        mean: sorted.reduce((sum, value) => sum + value, 0) / sorted.length,
        low: inside[0],
        high: inside[inside.length - 1],
        outliers: Array.from(outlierCounts.entries()),
    };
};

/** The player colour with some transparency, for filling the box. */
const withAlpha = (rgb: string, alpha: number) => rgb.replace("rgb(", "rgba(").replace(")", `, ${alpha})`);

const BoxPlot: React.FC<BoxPlotProps> = ({
                                             stats,
                                             includeTeams
                                         }) => {
    const t = useTranslations("statistics.boxPlot");

    const [valueKind, setValueKind] = useState<ValueKind>("hands");
    const [includeTeamGames, setIncludeTeamGames] = useState(true);

    const valuesOf = (data: PlayerData) => {
        if (valueKind === "hands") {
            return includeTeamGames ? data.allHands : data.allHandsNoTeams;
        }
        return includeTeamGames ? data.allScores : data.allScoresNoTeams;
    };

    // Highest median on top: the category axis is drawn from the bottom.
    const distributions = stats.getDataToShow(includeTeams)
        .map(data => distribution(data, valuesOf(data)))
        .filter((item): item is Distribution => item !== undefined)
        .sort((a, b) => a.median - b.median || a.mean - b.mean);

    const format = (value: number) => numberFormat.format(value);

    const boxTooltip = (item: Distribution) => [
        `<b>${escapeHtml(item.data.name)}</b>`,
        `${t("count")}: ${format(item.count)}`,
        `${t("max")}: ${format(item.max)}`,
        `${t("q3")}: ${format(item.q3)}`,
        `${t("median")}: ${format(item.median)}`,
        `${t("q1")}: ${format(item.q1)}`,
        `${t("min")}: ${format(item.min)}`,
        `${t("mean")}: ${format(item.mean)}`,
    ].join("<br/>");

    const option = {
        tooltip: {
            trigger: "item",
            confine: true,
            formatter: (params: { seriesId: string, dataIndex: number, data: { value: number[], count?: number } }) => {
                if (params.seriesId === "outliers") {
                    const [value, index] = params.data.value;
                    const name = distributions[index].data.name;
                    return `<b>${escapeHtml(name)}</b><br/>${format(value)} (${params.data.count} st)`;
                }
                const index = params.seriesId === "mean" ? params.data.value[1] : params.dataIndex;
                return boxTooltip(distributions[index]);
            },
        },
        grid: {left: 8, right: 24, top: 16, bottom: 40, containLabel: true},
        xAxis: {
            type: "value",
            name: valueKind === "hands" ? t("hand") : t("score"),
            nameLocation: "middle",
            nameGap: 28,
            scale: valueKind === "scores",
            axisLabel: {color: "#777", formatter: format},
            splitLine: {lineStyle: {color: "#eee"}},
        },
        yAxis: {
            type: "category",
            data: distributions.map(item => item.data.name),
            axisTick: {show: false},
            axisLabel: {
                fontSize: 13,
                formatter: (name: string, index: number) => `{p${index}|${escapeRichText(name)}}`,
                rich: Object.fromEntries(distributions.map((item, index) =>
                    [`p${index}`, {color: item.data.color, fontSize: 13, fontWeight: "bold"}])),
            },
        },
        series: [
            {
                id: "box",
                type: "boxplot",
                boxWidth: [12, 28],
                data: distributions.map(item => ({
                    value: [item.low, item.q1, item.median, item.q3, item.high],
                    itemStyle: {color: withAlpha(item.data.color, 0.25), borderColor: item.data.color, borderWidth: 1.5},
                })),
            },
            {
                id: "mean",
                type: "scatter",
                symbol: "diamond",
                symbolSize: 10,
                z: 3,
                data: distributions.map((item, index) => ({
                    value: [item.mean, index],
                    itemStyle: {color: "#fff", borderColor: item.data.color, borderWidth: 2},
                })),
            },
            {
                id: "outliers",
                type: "scatter",
                symbolSize: 6,
                data: distributions.flatMap((item, index) => item.outliers.map(([value, count]) => ({
                    value: [value, index],
                    count,
                    itemStyle: {color: item.data.color, opacity: 0.5},
                }))),
            },
        ],
    };

    return (
        <Box sx={{pt: 1}}>
            <Box sx={{display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, mb: 1}}>
                <ToggleButtonGroup
                    value={valueKind}
                    exclusive
                    size="small"
                    onChange={(_, value: ValueKind | null) => value && setValueKind(value)}>
                    <ToggleButton value="hands">{t("hands")}</ToggleButton>
                    <ToggleButton value="scores">{t("scores")}</ToggleButton>
                </ToggleButtonGroup>
                <FormControlLabel
                    control={<Switch checked={includeTeamGames}
                                     onChange={(event) => setIncludeTeamGames(event.target.checked)}/>}
                    label={t("includeTeamGames")}
                />
            </Box>
            <ReactEcharts
                option={option}
                notMerge={true}
                style={{height: `${Math.max(240, distributions.length * 44 + 72)}px`}}
            />
            <Typography variant="body2" sx={{fontStyle: "italic", color: "text.secondary", pt: 1}}>
                {t("note")}
            </Typography>
        </Box>
    );
};

export default BoxPlot;
