"use client";

import React, { useState } from "react";
import {Alert, Box, Button} from "@mui/material";
import RoundResultFields from "@/components/match/RoundResultFields";
import {EMPTY_ROUND, isRoundComplete, toRequestValues} from "@/lib/roundForm";
import {IdToName} from "@/types/db";
import {useTranslations} from "next-intl";

export default function RoundResultFormAdd({
  teamIdToName,
  matchId,
  round,
}: {
  readonly teamIdToName: IdToName;
  readonly matchId: string;
  /** The round this form registers. */
  readonly round: number;
}) {
  const t = useTranslations("match");
  const [values, setValues] = useState(EMPTY_ROUND);
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setError(false);
    fetch("/api/addResult", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({...toRequestValues(values), matchId, round}),
    })
        .then(async (response) => {
          // 409: the round is already registered. Reload to show it.
          if (!response.ok && response.status !== 409) {
            throw new Error(`HTTP ${response.status}: ${await response.text()}`);
          }
          window.location.reload();
        })
        .catch((error: unknown) => {
          console.error("Error adding result:", error);
          setError(true);
          setSubmitting(false);
        });
  };

  return (
      <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{mt: 3}}
      >
        <RoundResultFields teamIdToName={teamIdToName} values={values} onChange={setValues}/>
        {error && <Alert severity="error" sx={{mt: 2}}>{t("resultAddFailed")}</Alert>}
        <Button
            type="submit"
            variant="contained"
            className="button match-add-result-button"
            disabled={submitting || !isRoundComplete(values, teamIdToName)}
        >
          {t("addResult")}
        </Button>
      </Box>
  );
}
