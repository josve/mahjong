import React, {useState} from "react";
import ReactEcharts from "echarts-for-react";
import {Box, FormControl, InputLabel, MenuItem, Select, Typography, useMediaQuery, useTheme} from "@mui/material";
import {MahjongStats} from "@/lib/statistics";
import {computeScoreMetric, SCORE_METRIC_INFO, SCORE_METRICS, ScoreMetric} from "@/lib/scoreMetrics";
import {useTranslations} from "next-intl";

interface PlayerScoresChartProps {
  stats: MahjongStats;
  includeTeams: boolean;
}


const DAY_MS = 24 * 60 * 60 * 1000;
const monthFormat = new Intl.DateTimeFormat("sv-SE", {month: "short", year: "2-digit"});

// Labels are "YYYY-MM-DD". Pick a label granularity that suits the length of the period:
// days for up to a year, months for up to three years, and years for anything longer.
const createDateAxisLabel = (labels: string[]) => {
  const spanDays = labels.length > 1 ?
      (Date.parse(labels[labels.length - 1]) - Date.parse(labels[0])) / DAY_MS :
      0;
  // Only label the first game of each new year/month, so the same text is not repeated.
  const firstInPeriod = (periodLength: number) => (index: number) =>
      index === 0 || labels[index].slice(0, periodLength) !== labels[index - 1].slice(0, periodLength);

  if (spanDays > 3 * 365) {
    return {interval: firstInPeriod(4), formatter: (label: string) => label.slice(0, 4)};
  }
  if (spanDays > 365) {
    return {
      interval: firstInPeriod(7),
      formatter: (label: string) => monthFormat.format(new Date(`${label.slice(0, 7)}-01T12:00:00`)),
    };
  }
  // "2026-03-14" -> "14/3"
  return {
    formatter: (label: string) => {
      const [, month, day] = label.split("-");
      return `${Number(day)}/${Number(month)}`;
    },
  };
};

const PlayerScoresChart: React.FC<PlayerScoresChartProps> = ({
                                                               stats,
                                                               includeTeams
                                                             }) => {
  const t = useTranslations("statistics.scoreMetrics");
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [metric, setMetric] = useState<ScoreMetric>("total");
  const {lowerIsBetter, format: formatScore, referenceLine, step} = SCORE_METRIC_INFO[metric];

  const statsToUse = stats.getDataToShow(includeTeams);
  const values = computeScoreMetric(stats, statsToUse, metric);
  const lastValue = (index: number) => {
    const series = values[index];
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i] !== null) {
        return series[i] as number;
      }
    }
    return null;
  };

  // The legend doubles as the current standings: sorted by the latest value, with rank and value.
  const ranked = statsToUse
      .map((data, index) => ({data, value: lastValue(index)}))
      .sort((a, b) => {
        if (a.value === null || b.value === null) {
          return a.value === null ? 1 : -1;
        }
        return lowerIsBetter ? a.value - b.value : b.value - a.value;
      });
  const legendText: { [name: string]: string } = {};
  ranked.forEach(({data, value}, index) => {
    legendText[data.name] = value === null ?
        data.name :
        `${index + 1}. ${data.name}{score|${formatScore(value)}}`;
  });

  const scoreOptions = {
    animationDuration: 5000,
    tooltip: {
      trigger: "axis",
      order: lowerIsBetter ? "valueAsc" : "valueDesc",
      valueFormatter: (value: number) => formatScore(value),
      axisPointer: {type: "line", lineStyle: {color: "#999", type: "dashed"}},
    },
    legend: {
      type: isMobile ? "plain" : "scroll",
      bottom: 44,
      icon: "roundRect",
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 14,
      pageIconSize: 10,
      textStyle: {
        fontSize: 13,
        rich: {score: {color: "#888", fontSize: 12, padding: [0, 0, 0, 4]}},
      },
      data: ranked.map(({data}) => data.name),
      formatter: (name: string) => legendText[name] ?? name,
    },
    grid: {
      left: 8,
      // Room for the end labels on desktop; on mobile the legend shows the scores instead.
      right: isMobile ? 16 : 160,
      top: 24,
      bottom: isMobile ? 150 : 96,
      containLabel: true,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: stats.labels,
      axisLabel: {color: "#777", hideOverlap: true, ...createDateAxisLabel(stats.labels)},
      axisTick: {show: false},
      axisLine: {lineStyle: {color: "#ccc"}},
    },
    yAxis: {
      type: "value",
      inverse: lowerIsBetter,
      scale: metric !== "total" && metric !== "form",
      minInterval: metric === "standing" ? 1 : undefined,
      axisLabel: {color: "#777", formatter: formatScore},
      splitLine: {lineStyle: {color: "#eee"}},
    },
    dataZoom: [
      {type: "inside"},
      {
        type: "slider",
        bottom: 8,
        height: 22,
        brushSelect: false,
        showDetail: false,
        borderColor: "#ddd",
        fillerColor: "rgba(52, 120, 200, 0.12)",
      },
    ],
    series: statsToUse.map((data, index) => ({
      name: data.name,
      type: "line",
      data: values[index],
      connectNulls: true,
      color: data.color,
      smooth: step ? false : 0.3,
      step: step ? "end" : false,
      symbol: "circle",
      symbolSize: 4,
      lineStyle: {width: 2.5},
      emphasis: {focus: "series", lineStyle: {width: 4}},
      blur: {lineStyle: {opacity: 0.15}, itemStyle: {opacity: 0.15}},
      endLabel: {
        show: !isMobile,
        color: data.color,
        fontSize: 13,
        fontWeight: "bold",
        distance: 6,
        formatter: (params: { value: number }) => `${data.name}  ${formatScore(params.value)}`,
      },
      labelLayout: {moveOverlap: "shiftY"},
      ...(index === 0 && referenceLine !== undefined ? {
        markLine: {
          silent: true,
          symbol: "none",
          label: {show: false},
          lineStyle: {color: "#bbb", type: "solid", width: 1},
          data: [{yAxis: referenceLine}],
        },
      } : {}),
    })),
  };

  return (
      <Box>
        <Box sx={{display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, mb: 1}}>
          <FormControl size="small" sx={{minWidth: 240}}>
            <InputLabel id="score-metric-label">{t("label")}</InputLabel>
            <Select
                labelId="score-metric-label"
                label={t("label")}
                value={metric}
                onChange={(event) => setMetric(event.target.value as ScoreMetric)}>
              {SCORE_METRICS.map(item => (
                  <MenuItem key={item} value={item}>{t(item)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <Typography variant="body2" color="text.secondary" sx={{flex: "1 1 280px"}}>
            {t(`descriptions.${metric}`)}
          </Typography>
        </Box>
        <ReactEcharts
            option={scoreOptions}
            notMerge={true}
            style={{height: isMobile ? "560px" : "640px", paddingBottom: "20px"}}
        />
      </Box>
  );
};

export default PlayerScoresChart;
