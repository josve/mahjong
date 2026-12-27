import type {EChartsOption, LineSeriesOption, PieSeriesOption} from "echarts";
import type {useTranslations} from "next-intl";
import {escapeHtml} from "@/lib/formatting";
import {STARTING_SCORE} from "@/lib/gameRules";
import {MatchChartResponse} from "@/types/api";
import {Hand} from "@/types/db";

/** The x-axis is at least this long, so that the lines don't jump in the first rounds. */
const MIN_ROUNDS_ON_AXIS = 15;
const EMPTY_ROUNDS_AFTER_LAST = 5;
const MIN_SCORE_RANGE = 1000;

interface MatchChartOptionsInput {
  readonly data: Pick<MatchChartResponse, "hands" | "teamIdToName" | "teamColors">;
  /** Whether each point tells what the round after it gave, instead of the round that led to it. */
  readonly showPreviousRoundScore: boolean;
  readonly t: ReturnType<typeof useTranslations<"matchChart">>;
}

/** What ECharts gives the tooltip for each line. */
interface TooltipPoint {
  readonly seriesName?: string;
  readonly dataIndex: number;
  readonly value: unknown;
}

/** The number of played rounds; the first four hands are the starting positions. */
export function countRounds(hands: readonly Hand[]): number {
  return Math.floor(hands.length / 4 - 1);
}

function groupByTeam(hands: readonly Hand[]): Map<string, Hand[]> {
  const byTeam = new Map<string, Hand[]>();
  for (const hand of hands) {
    byTeam.set(hand.TEAM_ID, [...byTeam.get(hand.TEAM_ID) ?? [], hand]);
  }
  return byTeam;
}

function toCssColors(teamColors: MatchChartResponse["teamColors"]): Map<string, string> {
  return new Map(Object.entries(teamColors).map(([teamId, color]) =>
    [teamId, `rgb(${color.color_red}, ${color.color_green}, ${color.color_blue})`]));
}

/** The number of wins for each team, and under null the rounds that nobody won. */
function countWins(hands: readonly Hand[]): Map<string | null, number> {
  const wins = new Map<string | null, number>();
  const addWin = (teamId: string | null) => wins.set(teamId, (wins.get(teamId) ?? 0) + 1);
  for (const hand of hands) {
    if (hand.IS_WINNER) {
      addWin(hand.TEAM_ID);
    }
  }
  for (let round = 1; round <= countRounds(hands); round++) {
    if (!hands.slice(round * 4, (round + 1) * 4).some((hand) => hand.IS_WINNER)) {
      addWin(null);
    }
  }
  return wins;
}

function lowestOnAxis(minScore: number): number {
  return Math.min(0, Math.floor((minScore - 100) / 100) * 100);
}

function highestOnAxis(minScore: number, maxScore: number): number {
  const highest = Math.ceil((maxScore + 100) / 100) * 100;
  return Math.max(highest, lowestOnAxis(minScore) + MIN_SCORE_RANGE);
}

/** The options for the chart of a match: each team's score by round, and a pie with the wins. */
export function matchChartOptions({data, showPreviousRoundScore, t}: MatchChartOptionsInput): EChartsOption {
  const {hands} = data;
  const teamNames = new Map(Object.entries(data.teamIdToName));
  const colors = toCssColors(data.teamColors);
  const numRounds = countRounds(hands);
  const rounds = Array.from(
    {length: Math.max(MIN_ROUNDS_ON_AXIS, numRounds + EMPTY_ROUNDS_AFTER_LAST)},
    (_, index) => String(index + 1)
  );

  const winsPie: PieSeriesOption = {
    type: "pie",
    radius: ["14%", "22%"],
    center: ["10%", "18%"],
    data: [...countWins(hands)].map(([teamId, wins]) => {
      const color = teamId === null ? undefined : colors.get(teamId);
      return {
        value: wins,
        name: teamId === null ? t("noWinner") : teamNames.get(teamId) ?? t("unknownTeam"),
        label: {color},
        itemStyle: {borderColor: "white", borderWidth: 3, color: color ?? "transparent"},
      };
    }),
    tooltip: {show: false},
    label: {show: false, position: "center", textBorderWidth: 2, textBorderColor: "white"},
    emphasis: {
      label: {show: true, formatter: "{b}: {c} ({d}%)", fontSize: 18, fontWeight: "bold"},
    },
  };

  const startingScoreLine: LineSeriesOption = {
    type: "line",
    name: "Threshold",
    data: rounds.map(() => STARTING_SCORE),
    lineStyle: {color: "gray", type: [5, 5], width: 1},
    symbol: "none",
  };

  const teamLine = ([teamId, teamHands]: [string, Hand[]]): LineSeriesOption => {
    const color = colors.get(teamId) ?? "black";
    let score = STARTING_SCORE;
    return {
      type: "line",
      name: teamId,
      data: teamHands.map((hand) => {
        score += hand.HAND_SCORE;
        // The rounds that the team won are marked with a circle.
        const isWinner = teamHands.at(showPreviousRoundScore ? hand.ROUND + 1 : hand.ROUND)?.IS_WINNER;
        return {
          value: score,
          symbolSize: isWinner ? 18 : 0,
          itemStyle: {color: "white", borderColor: color, borderWidth: 4},
        };
      }),
      lineStyle: {color, width: 7, cap: "round"},
      smooth: 0.4,
      symbol: "circle",
      endLabel: {
        show: true,
        distance: 18,
        color,
        fontSize: 18,
        fontWeight: "bold",
        textBorderWidth: 2,
        textBorderColor: "white",
        formatter: ({value}) => `${String(value)} ${teamNames.get(teamId) ?? t("unknownTeam")}`,
      },
    };
  };

  const tooltipLine = ({seriesName = "", dataIndex, value}: TooltipPoint): string | null => {
    const teamName = teamNames.get(seriesName);
    if (!teamName) {
      return null; // The line for the starting score.
    }
    const marker = `<span style="display:inline-block;width:10px;height:10px;background-color:${colors.get(seriesName) ?? "black"};margin-right:5px;"></span>`;
    const text = `${marker}${escapeHtml(teamName)}: ${String(value)}`;

    const round = showPreviousRoundScore ? dataIndex + 1 : dataIndex;
    const hand = round > 0 && hands.find(({ROUND, TEAM_ID}) => ROUND === round && TEAM_ID === seriesName);
    if (!hand) {
      return text;
    }
    const details = t("handDetails", {
      wind: hand.WIND,
      hand: hand.HAND,
      isWinner: String(Boolean(hand.IS_WINNER)),
      score: hand.HAND_SCORE > 0 ? `+${hand.HAND_SCORE}` : hand.HAND_SCORE,
    });
    return `${text} (${escapeHtml(details)})`;
  };

  return {
    animationDuration: 500,
    tooltip: {
      trigger: "axis",
      formatter: (points) => [points].flat().map(tooltipLine).filter((line) => line !== null).join("<br/>"),
    },
    grid: {left: "3%", right: "4%", bottom: "3%", containLabel: false},
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: rounds,
      axisLabel: {
        // The first point is the starting score, before round 1.
        formatter: (value: string) => {
          const round = Number(value) - 1;
          return round > 0 && round <= numRounds ? String(round) : "";
        },
      },
    },
    yAxis: {
      type: "value",
      min: ({min}) => lowestOnAxis(min),
      max: ({min, max}) => highestOnAxis(min, max),
      splitLine: {show: true},
      axisLabel: {formatter: (value: number) => String(value)},
    },
    series: [winsPie, startingScoreLine, ...[...groupByTeam(hands)].map(teamLine)],
  };
}
