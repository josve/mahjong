import React, {useState} from "react";
import ReactEcharts from "echarts-for-react";
import {Box, ToggleButton, ToggleButtonGroup} from "@mui/material";
import {MahjongStats, PlayerData} from "@/lib/statistics";
import {escapeHtml, escapeRichText} from "@/lib/formatting";
import {useTranslations} from "next-intl";

interface MahjongWinsChartProps {
  stats: MahjongStats;
  includeTeams: boolean;
}

type ValueMode = "count" | "rate";

const countFormat = new Intl.NumberFormat("sv-SE");
const axisRateFormat = new Intl.NumberFormat("sv-SE", {style: "percent", maximumFractionDigits: 0});
const rateFormat = new Intl.NumberFormat("sv-SE", {style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1});

const winRate = (data: PlayerData) => data.numRounds > 0 ? data.wins / data.numRounds : 0;

const MahjongWinsChart: React.FC<MahjongWinsChartProps> = ({
                                                             stats,
                                                             includeTeams
                                                           }) => {
  const t = useTranslations("statistics");
  const [valueMode, setValueMode] = useState<ValueMode>("count");
  const showRate = valueMode === "rate";

  const valueOf = (data: PlayerData) => showRate ? winRate(data) : data.wins;
  const format = (value: number) => showRate ? rateFormat.format(value) : countFormat.format(value);

  // Highest value on top: the y axis of a bar chart is drawn from the bottom.
  const players = [...stats.getDataToShow(includeTeams)].sort((a, b) => valueOf(a) - valueOf(b));

  const winsOptions = {
    title: {
      text: showRate ? t("mahjongWinRateTitle") : t("mahjongWinsTitle"),
      left: "center",
      textStyle: {fontSize: 16},
    },
    tooltip: {
      trigger: "item",
      formatter: (params: { dataIndex: number }) => {
        const data = players[params.dataIndex];
        return `<b>${escapeHtml(data.name)}</b><br/>` + t("mahjongWinsTooltip", {
          wins: countFormat.format(data.wins),
          rounds: countFormat.format(data.numRounds),
          rate: rateFormat.format(winRate(data)),
        });
      },
    },
    grid: {left: 8, right: 72, top: 72, bottom: 8, containLabel: true},
    xAxis: {
      type: "value",
      splitNumber: 4,
      axisLabel: {
        color: "#777",
        hideOverlap: true,
        formatter: (value: number) => showRate ? axisRateFormat.format(value) : countFormat.format(value),
      },
      splitLine: {lineStyle: {color: "#eee"}},
    },
    yAxis: {
      type: "category",
      data: players.map(data => data.name),
      axisTick: {show: false},
      axisLine: {lineStyle: {color: "#ccc"}},
      axisLabel: {
        fontSize: 13,
        // Each name in its player colour.
        formatter: (name: string, index: number) => `{p${index}|${escapeRichText(name)}}`,
        rich: Object.fromEntries(players.map((data, index) =>
            [`p${index}`, {color: data.color, fontSize: 13, fontWeight: "bold"}])),
      },
    },
    series: [
      {
        name: t("mahjongWinsSeries"),
        type: "bar",
        barMaxWidth: 28,
        data: players.map(data => ({
          value: valueOf(data),
          itemStyle: {color: data.color, borderRadius: [0, 4, 4, 0]},
        })),
        label: {
          show: true,
          position: "right",
          color: "#555",
          fontWeight: "bold",
          formatter: (params: { value: number }) => format(params.value),
        },
        emphasis: {itemStyle: {shadowBlur: 6, shadowColor: "rgba(0, 0, 0, 0.3)"}},
        ...(showRate ? {
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: {color: "#999", type: "dashed"},
            label: {
              position: "end",
              color: "#777",
              formatter: (params: { value: number }) => `${t("average")} ${rateFormat.format(params.value)}`,
            },
            data: [{type: "average"}],
          },
        } : {}),
      },
    ],
  };

  return (
    <Box>
      <ToggleButtonGroup
          value={valueMode}
          exclusive
          size="small"
          sx={{mb: 1}}
          onChange={(_, value: ValueMode | null) => value && setValueMode(value)}>
        <ToggleButton value="count">{t("mahjongWinValues.count")}</ToggleButton>
        <ToggleButton value="rate">{t("mahjongWinValues.rate")}</ToggleButton>
      </ToggleButtonGroup>
      <ReactEcharts
          option={winsOptions}
          notMerge={true}
          style={{height: `${Math.max(240, players.length * 44 + 80)}px`}}
      />
    </Box>
  );
};

export default MahjongWinsChart;
