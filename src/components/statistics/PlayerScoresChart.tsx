import React from "react";
import ReactEcharts from "echarts-for-react";
import {useMediaQuery, useTheme} from "@mui/material";
import {MahjongStats} from "@/lib/statistics";

interface PlayerScoresChartProps {
  stats: MahjongStats;
  includeTeams: boolean;
}

const numberFormat = new Intl.NumberFormat("sv-SE");
const formatScore = (value: number) => numberFormat.format(value);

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
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const statsToUse = stats.getDataToShow(includeTeams);
  const lastScore = (scores: number[]) => scores.length > 0 ? scores[scores.length - 1] : 0;

  // The legend doubles as the current standings: sorted by score, with rank and score.
  const ranked = [...statsToUse].sort((a, b) => lastScore(b.scores) - lastScore(a.scores));
  const legendText: { [name: string]: string } = {};
  ranked.forEach((data, index) => {
    legendText[data.name] = `${index + 1}. ${data.name}{score|${formatScore(lastScore(data.scores))}}`;
  });

  const scoreOptions = {
    animationDuration: 5000,
    tooltip: {
      trigger: "axis",
      order: "valueDesc",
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
      data: ranked.map(data => data.name),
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
      data: data.scores,
      color: data.color,
      smooth: 0.3,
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
      ...(index === 0 ? {
        markLine: {
          silent: true,
          symbol: "none",
          label: {show: false},
          lineStyle: {color: "#bbb", type: "solid", width: 1},
          data: [{yAxis: 0}],
        },
      } : {}),
    })),
  };

  return (<ReactEcharts
      option={scoreOptions}
      notMerge={true}
      style={{height: isMobile ? "560px" : "640px", paddingBottom: "20px"}}
  />);
};

export default PlayerScoresChart;
