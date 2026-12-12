"use client";
import React, {useEffect, useRef, useState} from "react";
import ReactEcharts from "echarts-for-react";
import {Alert, Box, Button, CircularProgress, Typography} from "@mui/material";
import {capitalize, formatDate} from "@/lib/formatting";
import {MatchChartResponse} from "@/types/api";
import {Hand, TeamIdToPlayerIds} from "@/types/db";
import {HandWithScore} from "@/types/components";
import type {EChartsOption} from "echarts-for-react";
import Confetti from 'react-confetti'
import LastRoundDisplay from "@/components/match/LastRoundDisplay";
import MatchStandings, {standingsTeams} from "@/components/match/MatchStandings";
import {buildRounds, Round} from "@/lib/rounds";
import {useTranslations} from "next-intl";

interface Props {
  readonly matchId: string;
  readonly autoReload: boolean;
  readonly showPreviousRoundScore: boolean;
  readonly teamIdToPlayerIds: TeamIdToPlayerIds;
  readonly playerId: string | undefined;
  readonly isEditable: boolean;
}

export type { Round };

/** Escapes text put into the HTML of a chart tooltip, such as team names that users can change. */
function escapeHtml(text: string): string {
  return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
}

/** The hands as a string that only changes when a hand does, whatever order the rows came back in. */
function handsSignature(hands: Hand[]): string {
  const sorted = [...hands].sort((a, b) => a.ROUND - b.ROUND || a.TEAM_ID.localeCompare(b.TEAM_ID));
  return JSON.stringify(sorted);
}

export default function MatchChartClient({
                                           matchId,
                                           autoReload,
                                           showPreviousRoundScore,
                                           teamIdToPlayerIds,
                                           playerId,
                                           isEditable,
                                         }: Props) {
  const t = useTranslations();
  const [data, setData] = useState<MatchChartResponse | null>(null);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  // The hands last shown, so polling notices corrected rounds as well as new ones.
  const lastHandsJson = useRef<string | null>(null);
  // How many times confetti has been fired; 0 means none yet.
  const [confettiBurst, setConfettiBurst] = useState<number>(0);
  // The latest round already celebrated or shown when the page loaded.
  const latestRoundSeen = useRef<number | null>(null);
  const [handsToShow, setHandsToShow] = useState<Round>({hands: [], maxHand: 0, maxScore: 0});
  const [showAllRounds, setShowAllRounds] = useState<boolean>(false);
  const [allHandsExceptFirst, setAllHandsExceptFirst] = useState<Round[]>([]);

  const toggleShowAllRounds = () => {
    setShowAllRounds(!showAllRounds);
  };

  useEffect(() => {
    const hands = data?.hands;
    if (hands && hands.length > 4) {
      const result = buildRounds(hands);

      // Reverse the result array if needed
      result.reverse();

      // Update the state
      setAllHandsExceptFirst(result);
    }
  }, [data]);


  useEffect(() => {

    if (allHandsExceptFirst && allHandsExceptFirst.length > 0) {
      setHandsToShow(allHandsExceptFirst[0]);
    }

  }, [allHandsExceptFirst]);

  useEffect(() => {
    if (!data || !isEditable) {
      return;
    }
    const latestRound = Math.max(0, ...data.hands.map((hand: Hand) => hand.ROUND));
    // Celebrate a round once, when it arrives; a corrected round is not a new win.
    // The live view starts from the rounds already played. The register page reloads right
    // after a round is added, so there the latest round on load is the one just registered.
    if (latestRoundSeen.current === null) {
      latestRoundSeen.current = autoReload ? latestRound : latestRound - 1;
    }
    if (latestRound <= latestRoundSeen.current) {
      return;
    }
    latestRoundSeen.current = latestRound;

    const winner = data.hands.find((hand: Hand) => hand.ROUND === latestRound && hand.IS_WINNER)?.TEAM_ID;
    const isMyWin = !!winner && !!playerId
        && (winner == playerId || (teamIdToPlayerIds[winner] ?? []).some((teamPlayerId) => teamPlayerId == playerId));
    if (isMyWin) {
      // A new key starts a fresh burst, also when the same team wins again.
      setConfettiBurst((burst) => burst + 1);
    }
  }, [data]);

  const fetchChartData = async (): Promise<MatchChartResponse | null> => {
    try {
      const response = await fetch(`/api/matchChart?matchId=${matchId}`);
      if (!response.ok) {
        console.error(`Error fetching match chart data: HTTP ${response.status}`, await response.text());
        return null;
      }
      return await response.json();
    } catch (error) {
      console.error("Error fetching match chart data:", error);
      return null;
    }
  };

  const fetchData = async () => {
    setLoadFailed(false);
    const data = await fetchChartData();
    if (data) {
      lastHandsJson.current = handsSignature(data.hands);
      setData(data);
    } else {
      setLoadFailed(true);
    }
  };

  useEffect(() => {
    fetchData();
  }, [matchId]);

  useEffect(() => {
    if (autoReload) {
      const interval = setInterval(async () => {
        const newData = await fetchChartData();
        const newHandsJson = newData && handsSignature(newData.hands);
        if (newData && newHandsJson !== lastHandsJson.current) {
          lastHandsJson.current = newHandsJson;
          setData(newData);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [autoReload, matchId]);

  if (!data) {
    if (loadFailed) {
      return <Alert
          severity="error"
          sx={{mt: 2}}
          action={<Button color="inherit" size="small" onClick={fetchData}>{t("matchChart.retry")}</Button>}
      >
        {t("matchChart.loadFailed")}
      </Alert>;
    }
    return <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: 'calc(100vh - 150px)',
        }}
    ><CircularProgress/>
    </Box>;
  }

  const {hands, teamIdToName, teamColors} = data;

  // Get the hands for each team
  const teamHands = hands.reduce((acc: {
    [teamId: string]: HandWithScore[];
  }, hand: Hand) => {
    acc[hand.TEAM_ID] = acc[hand.TEAM_ID] || [];
    acc[hand.TEAM_ID].push(hand);
    return acc;
  }, {});

  // For each team, sum the HAND_SCORE for each round and add to the hands objects
  for (const teamId in teamHands) {
    const teamHand = teamHands[teamId];
    let totalScore = 0;
    for (const item of teamHand) {
      totalScore += item.HAND_SCORE;
      item.SCORE = totalScore;
    }
  }

  const numRounds = Math.floor(hands.length / 4 - 1);

  const roundsToShow = Math.max(15, numRounds + 5);

  // Initialize rounds starting from 1
  const rounds = Array.from({length: roundsToShow}, (_, i) =>
      (i + 1).toString()
  );

  const unknownTeam = t("matchChart.unknownTeam");
  const getTeamName = (teamId: string) => {
    return teamIdToName[teamId] || unknownTeam;
  };

  let series = [];

  // Calculate the percentage of wins for each player
  const winCounts = hands.reduce((acc: {
    [teamId: string]: number
  }, hand: Hand) => {
    if (hand.IS_WINNER) {
      acc[hand.TEAM_ID] = (acc[hand.TEAM_ID] || 0) + 1;
    }
    return acc;
  }, {});

  // Add no-winner team for rounds with no IS_WINNER
  for (let i = 1; i <= numRounds; i++) {
    const roundHands = hands.slice(i * 4, (i + 1) * 4);
    const hasWinner = roundHands.some((hand: Hand) => hand.IS_WINNER);
    if (!hasWinner) {
      winCounts["no-winner"] = (winCounts["no-winner"] || 0) + 1;
    }
  }

  const totalWins = numRounds;

  const pieData = Object.keys(winCounts).map((teamId) => ({
    value: winCounts[teamId],
    name: teamId === "no-winner" ? t("matchChart.noWinner") : getTeamName(teamId),
    label: {
      color: teamColors[teamId],
    },
    itemStyle: {
      borderColor: "white",
      borderWidth: 3,
      color:
          teamColors[teamId]
              ? `rgb(${teamColors[teamId].color_red}, ${teamColors[teamId].color_green}, ${teamColors[teamId].color_blue})`
              : "transparent", // Use transparent if no color is found
      formatter: (params: any) => {
        if (Array.isArray(params)) {
          return params
              .map((param) => {
                const teamName = getTeamName(param.seriesName);
                if (teamName !== unknownTeam) {
                  const windHand = param.data.name.WIND_HAND;
                  const handScore = param.data.name.HAND_SCORE;
                  const isWinner = param.data.name.IS_WINNER;
                  return `${teamName}: ${
                      param.value - 500
                  } (${t("matchChart.handDetails", {wind: windHand, hand: "HAND", isWinner: String(!!isWinner), score: handScore})})`;
                }
                return null;
              })
              .filter((text) => text !== null)
              .join("<br/>");
        } else {
          const teamName = getTeamName(params.name);
          const percentage = ((params.value / totalWins) * 100).toFixed(2);
          return t("matchChart.winsTooltip", {team: teamName, wins: params.value, percentage});
        }
      },
    },
  }));

  series.push({
    type: "pie",
    radius: ["14%", "22%"],
    center: ["10%", "18%"],
    data: pieData,
    tooltip: {
      show: false,
      splitLine: {
        show: true, // Show horizontal grid lines
      },
    },
    textStyle: {
      align: "left", // Align text to the left
    },
    label: {
      show: false,
      position: "center",
      emphasis: {
        show: true,
        formatter: "{b}: {c} ({d}%)",
        fontSize: 18,
        fontWeight: "bold",
      },
      textBorderWidth: 2,
      textBorderColor: "white",
    },
  });


  series.push({
    data: rounds.map(() => 500),
    type: "line",
    name: "Threshold",
    lineStyle: {
      color: "gray",
      type: [5, 5], //custom dash
      width: 1,
      splitLine: {
        show: true, // Show horizontal grid lines
      },
    },
    yAxis: {
      type: "value",
      splitLine: {
        show: true, // Show grid lines for y-axis
      },
    },
    symbol: "none",
    label: {
      show: false,
    },
  });


  for (const teamId in teamHands) {
    const color = teamColors[teamId]
        ? `rgb(${teamColors[teamId].color_red}, ${teamColors[teamId].color_green}, ${teamColors[teamId].color_blue})`
        : "black"; // Default color if no color is found


    const allRoundsForTeam = teamHands[teamId];

    const scores = allRoundsForTeam.map((round: HandWithScore) => {

      const currentRoundIndex = round.ROUND;
      const winnerRoundIndex = showPreviousRoundScore ? currentRoundIndex + 1 : currentRoundIndex;
      const winnerRound = allRoundsForTeam[winnerRoundIndex];
      const isWinner = winnerRound?.IS_WINNER;

      return {
        value: (round.SCORE ? round.SCORE : 0) + 500,
        name: round,
        itemStyle: {
          color: isWinner ? "white" : "transparent",
          borderColor: color, // Use line color
          borderWidth: isWinner ? 4 : 0,
          fontWeight: "bold", // Make the text bold
        }
      };
    });

    series.push({
      data: scores,
      type: "line",
      name: teamId,
      lineStyle: {
        color: color,
        width: 7, // Adjust the line thickness
        cap: "round",
      },
      smooth: 0.4,
      symbol: "circle",
      symbolSize: (ignore: any, params: any) => {
        return params.data.itemStyle.borderWidth == 4 ? 18 : 0; // Make the circles larger
      },
      endLabel: {
        show: true,
        position: "right",
        distance: 18,
        color: color,
        fontSize: 18,
        fontWeight: "bold",
        textBorderWidth: 2,
        textBorderColor: "white",
        formatter: (params: any) => {
          if (params.dataIndex === scores.length - 1) {
            return `${params.value} ${getTeamName(teamId)}`;
          }
        },
      },
    });
  }

  const options: EChartsOption = {
    animationDuration: "500",
    tooltip: {
      trigger: "axis",
      formatter: (params: any) => {
        if (params.some((param: any) => param.seriesType === "pie")) {
          return ""; // Hide tooltip when hovering over pie chart
        }

        const dataIndex = params[0].dataIndex;


        const scoreIndex = showPreviousRoundScore ? dataIndex + 1 : dataIndex;

        const scoreHands = hands.filter((hand: Hand) => hand.ROUND == scoreIndex);
        const showScore = showPreviousRoundScore ? scoreHands.length === 4 : params[0].dataIndex !== 0;


        return params
            .map((param: any) => {
              const teamName = getTeamName(param.seriesName);
              if (teamName !== unknownTeam) {
                const color = teamColors[param.seriesName]
                    ? `rgb(${teamColors[param.seriesName].color_red}, ${
                        teamColors[param.seriesName].color_green
                    }, ${teamColors[param.seriesName].color_blue})`
                    : "black";

                if (showScore) {
                  const teamId = param.data.name.TEAM_ID;
                  const scoreHand = scoreHands.find((hand: Hand) => hand.TEAM_ID === teamId)!;
                  const windHand = scoreHand.WIND;
                  const handScore = scoreHand.HAND_SCORE;
                  const isWinner = scoreHand.IS_WINNER;
                  const formattedHandScore =
                      handScore > 0 ? `+${handScore}` : handScore;
                  const details = t("matchChart.handDetails", {
                    wind: windHand,
                    hand: scoreHand.HAND,
                    isWinner: String(!!isWinner),
                    score: formattedHandScore,
                  });
                  return `<span style="display:inline-block;width:10px;height:10px;background-color:${color};margin-right:5px;"></span>${escapeHtml(teamName)}: ${
                      param.value
                  } (${escapeHtml(details)})`;
                } else {
                  return `<span style="display:inline-block;width:10px;height:10px;background-color:${color};margin-right:5px;"></span>${escapeHtml(teamName)}: ${
                      param.value
                  }`;
                }
              }
              return null;
            })
            .filter((text: any) => text !== null)
            .join("<br/>");
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: "3%",
      containLabel: false,
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: rounds,
      startValue: 0,
      axisLabel: {
        formatter: (value: string) => {
          const roundNumber = parseInt(value, 10);
          if ((roundNumber - 1) == 0) {
            return "";
          }

          const actualMatchLength = Math.floor(hands.length / 4);
          return roundNumber <= actualMatchLength ? roundNumber - 1 : "";
        },
      },
    },
    yAxis: {
      type: "value",
      min: (value: { min: number; }) => {
        return Math.min(0, Math.floor((value.min - 100) / 100) * 100);
      },
      max: (value: { min: number; max: number; }) => {
        const minValue = Math.min(0, Math.floor((value.min - 100) / 100) * 100);
        const maxValue = Math.ceil((value.max + 100) / 100) * 100;
        if (maxValue - minValue < 1000) {
          return maxValue + (1000 - Math.abs(minValue - maxValue));
        }
        return maxValue;
      },
      splitLine: {
        show: true, // Show grid lines for y-axis
      },
      axisLabel: {
        formatter: (value: number) => {
          return value.toString();
        },
      },
    },
    series: series,
  };

  return (
      <>
        {confettiBurst > 0 && (
            <Confetti
                key={confettiBurst}
                recycle={false}
            />)}

        <div>
          <div className="multi-title-header">
            <h1>{data?.match?.NAME}</h1>
            <h2 style={{textAlign: "left"}}>{t("common.rounds", {count: numRounds})}</h2>
          </div>
          <div className="label">
            {capitalize(formatDate(data?.match?.TIME))}
          </div>
          {data?.match?.COMMENT && (
              <div className="label">
                {data?.match?.COMMENT}
              </div>
          )}
        </div>

        <MatchStandings
            teams={standingsTeams(hands, teamIdToName, teamColors)}
            round={Math.max(0, ...hands.map((hand: Hand) => hand.ROUND))}
        />

        <ReactEcharts
            option={options}
            style={{height: "600px"}}
        />
        {handsToShow && handsToShow.hands.length > 0 && !showAllRounds && (<>
          <Typography variant="h5" style={{paddingTop: 30, paddingBottom: 10}}>{t("matchChart.latestRound")}</Typography>
          <LastRoundDisplay teamIdToName={data.teamIdToName} round={handsToShow}/>
          <Button style={{marginTop: 20}} variant="outlined" onClick={toggleShowAllRounds}>{t("matchChart.showAllRounds")}</Button>
        </>)}
        {handsToShow && handsToShow.hands.length > 0 && showAllRounds && (<>
          <Typography variant="h5" style={{paddingTop: 30, paddingBottom: 10}}>{t("matchChart.allRounds")}</Typography>
          {allHandsExceptFirst.map(((round) => (
              <Box style={{paddingTop: 10}}>
                <LastRoundDisplay teamIdToName={data.teamIdToName} round={round}/>
              </Box>
          )))}
          <Button style={{marginTop: 20}} variant="outlined" onClick={toggleShowAllRounds}>{t("matchChart.showLatestRound")}</Button>
        </>)}
      </>
  );
}
