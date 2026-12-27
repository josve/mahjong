"use client";
import React, {useMemo, useState} from "react";
import ReactEcharts from "echarts-for-react";
import {Alert, Box, Button, CircularProgress, Typography} from "@mui/material";
import {useTranslations} from "next-intl";
import LastRoundDisplay from "@/components/match/LastRoundDisplay";
import MatchStandings, {standingsTeams} from "@/components/match/MatchStandings";
import WinConfetti from "@/components/match/WinConfetti";
import {useMatchChart} from "@/components/match/useMatchChart";
import {capitalize, formatDate} from "@/lib/formatting";
import {countRounds, matchChartOptions} from "@/lib/matchChartOptions";
import {buildRounds} from "@/lib/rounds";
import {MatchChartResponse} from "@/types/api";
import {TeamIdToPlayerIds} from "@/types/db";

interface Props {
  readonly matchId: string;
  readonly autoReload: boolean;
  readonly showPreviousRoundScore: boolean;
  readonly teamIdToPlayerIds: TeamIdToPlayerIds;
  readonly playerId: string | undefined;
  readonly isEditable: boolean;
}

export default function MatchChartClient({
                                           matchId,
                                           autoReload,
                                           showPreviousRoundScore,
                                           teamIdToPlayerIds,
                                           playerId,
                                           isEditable,
                                         }: Props) {
  const t = useTranslations("matchChart");
  const {data, loadFailed, load} = useMatchChart({matchId, autoReload});
  const options = useMemo(
      () => data && matchChartOptions({data, showPreviousRoundScore, t}),
      [data, showPreviousRoundScore, t]
  );

  if (data) {
    const {hands, teamIdToName, teamColors} = data;
    return (
        <>
          {/* The register page reloads right after a round is added, so there the latest round
              on load is the one just registered. The live view starts from the rounds already played. */}
          {isEditable && (
              <WinConfetti
                  hands={hands}
                  playerId={playerId}
                  teamIdToPlayerIds={teamIdToPlayerIds}
                  celebrateLatestOnLoad={!autoReload}
              />)}
          <MatchTitle data={data}/>
          <MatchStandings
              teams={standingsTeams(hands, teamIdToName, teamColors)}
              round={Math.max(0, ...hands.map((hand) => hand.ROUND))}
          />
          <ReactEcharts option={options} style={{height: "600px"}}/>
          <PlayedRounds data={data}/>
        </>
    );
  }

  if (loadFailed) {
    return (
        <Alert
            severity="error"
            sx={{mt: 2}}
            action={<Button color="inherit" size="small" onClick={() => void load()}>{t("retry")}</Button>}
        >
          {t("loadFailed")}
        </Alert>
    );
  }
  return (
      <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: 'calc(100vh - 150px)',
          }}
      >
        <CircularProgress/>
      </Box>
  );
}

interface DataProps {
  readonly data: MatchChartResponse;
}

function MatchTitle({data: {match, hands}}: DataProps) {
  const t = useTranslations("common");
  return (
      <div>
        <div className="multi-title-header">
          <h1>{match.NAME}</h1>
          <h2 style={{textAlign: "left"}}>{t("rounds", {count: countRounds(hands)})}</h2>
        </div>
        <div className="label">{capitalize(formatDate(match.TIME))}</div>
        {match.COMMENT && <div className="label">{match.COMMENT}</div>}
      </div>
  );
}

/** The latest round, or all of them with the latest first. */
function PlayedRounds({data: {hands, teamIdToName}}: DataProps) {
  const t = useTranslations("matchChart");
  const [showAll, setShowAll] = useState(false);
  const rounds = useMemo(() => buildRounds(hands).reverse(), [hands]);

  if (rounds.length === 0) {
    return null;
  }
  return (
      <>
        <Typography variant="h5" style={{paddingTop: 30, paddingBottom: 10}}>
          {t(showAll ? "allRounds" : "latestRound")}
        </Typography>
        {showAll
            ? rounds.map((round) => (
                <Box key={round.hands[0].ROUND} style={{paddingTop: 10}}>
                  <LastRoundDisplay teamIdToName={teamIdToName} round={round}/>
                </Box>
            ))
            : <LastRoundDisplay teamIdToName={teamIdToName} round={rounds[0]}/>}
        <Button
            style={{marginTop: 20}}
            variant="outlined"
            onClick={() => {
              setShowAll(!showAll);
            }}
        >
          {t(showAll ? "showLatestRound" : "showAllRounds")}
        </Button>
      </>
  );
}
