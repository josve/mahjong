import React from "react";
import { Metadata } from "next";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import { getTranslations } from "next-intl/server";
import type messages from "../../../messages/sv.json";

type Scoreboard = typeof messages.scoreboard;

type Score = { type: "add" | "multiply"; value: number };

/** Basic points per tile category, as [exposed, concealed] for pungs and kongs. */
const BASIC_SCORES: { key: keyof Scoreboard["basic"]; pung: [number, number]; kong: [number, number] }[] = [
  { key: "simples", pung: [2, 4], kong: [8, 16] },
  { key: "terminals", pung: [4, 8], kong: [16, 32] },
  { key: "winds", pung: [4, 8], kong: [16, 32] },
  { key: "dragons", pung: [4, 8], kong: [16, 32] },
];

const OTHER_SCORES: { key: keyof Scoreboard["other"]; value: number }[] = [
  { key: "pairDragons", value: 2 },
  { key: "pairOwnWind", value: 2 },
  { key: "flowerSeason", value: 4 },
];

const MULTIPLIERS: ({ key: keyof Scoreboard["multipliers"] } & Score)[] = [
  { key: "ownWind", type: "multiply", value: 2 },
  { key: "dragons", type: "multiply", value: 2 },
  { key: "threeConcealed", type: "multiply", value: 2 },
  { key: "fullStraight", type: "multiply", value: 2 },
];

const WINNER_SCORES: ({ key: keyof Scoreboard["winner"] } & Score)[] = [
  { key: "mahjong", type: "add", value: 10 },
  { key: "selfDrawn", type: "add", value: 2 },
  { key: "concealedDiscard", type: "add", value: 2 },
  { key: "noPoints", type: "add", value: 10 },
  { key: "concealedSelfDrawn", type: "multiply", value: 2 },
  { key: "lastTile", type: "multiply", value: 2 },
  { key: "kongReplacement", type: "multiply", value: 2 },
  { key: "halfFlush", type: "multiply", value: 2 },
  { key: "fullFlush", type: "multiply", value: 8 },
  { key: "noChows", type: "multiply", value: 2 },
];

/** A score badge: green "+n" for points that are added, purple "×n" for multipliers. */
function ScoreChip({ type, value }: Score) {
  return (
      <Box component="span" className={`score-board-chip score-board-chip-${type}`}>
        {type === "add" ? `+${value}` : `×${value}`}
      </Box>
  );
}

function ScoreRow({ label, note, score }: { label: string; note?: string; score: Score }) {
  return (
      <Box className="score-board-row">
        <Typography component="span">
          {label}
          {note && <span className="score-board-note">{note}</span>}
        </Typography>
        <ScoreChip {...score} />
      </Box>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("app.pageTitle", { title: t("scoreboard.title") }),
  };
}

export default async function ScoreboardPage() {
  const t = await getTranslations("scoreboard");

  return (
      <Box>
        <h1>
          {t("title")}
        </h1>
        <h2 className="score-board-header">
          {t("basicTitle")}
        </h2>
        <Paper>
          <Box className="score-board-section">
          <Table size="medium" className="score-board-matrix">
            <TableHead>
              <TableRow>
                <TableCell></TableCell>
                <TableCell colSpan={2}>{t("pung")}</TableCell>
                <TableCell colSpan={2}>{t("kong")}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell></TableCell>
                <TableCell>{t("exposed")}</TableCell>
                <TableCell>{t("concealed")}</TableCell>
                <TableCell>{t("exposed")}</TableCell>
                <TableCell>{t("concealed")}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {BASIC_SCORES.map(({ key, pung, kong }) => (
                <TableRow key={key}>
                  <TableCell>{t(`basic.${key}`)}</TableCell>
                  <TableCell>{pung[0]}</TableCell>
                  <TableCell className="score-board-concealed">{pung[1]}</TableCell>
                  <TableCell>{kong[0]}</TableCell>
                  <TableCell className="score-board-concealed">{kong[1]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </Box>
        </Paper>
        <Paper>
          <Box className="score-board-section">
            {OTHER_SCORES.map(({ key, value }) => (
              <ScoreRow
                  key={key}
                  label={t(`other.${key}`)}
                  note={key === "flowerSeason" ? t("flowerSeasonNote") : undefined}
                  score={{ type: "add", value }}
              />
            ))}
          </Box>
        </Paper>

        <h2 className="score-board-header">
          {t("multipliersTitle")}
        </h2>
        <Paper>
          <Box className="score-board-section">
            {MULTIPLIERS.map(({ key, ...score }) => (
              <ScoreRow key={key} label={t(`multipliers.${key}`)} score={score} />
            ))}
          </Box>
        </Paper>

        <h2 className="score-board-header">
          {t("winnerTitle")}
        </h2>
        {(["add", "multiply"] as const).map((type) => (
            <Paper key={type}>
              <Box className="score-board-section">
                {WINNER_SCORES.filter((score) => score.type === type).map(({ key, ...score }) => (
                  <ScoreRow key={key} label={t(`winner.${key}`)} score={score} />
                ))}
              </Box>
            </Paper>
        ))}
      </Box>
  );
}
