"use client";

import React, {useState} from "react";
import {Alert, Box, Button, Snackbar} from "@mui/material";
import {useRouter} from "next/navigation";
import RoundResultFields from "@/components/match/RoundResultFields";
import {isRoundComplete, toRoundFormValues, toRequestValues} from "@/lib/roundForm";
import {Hand, IdToName} from "@/types/db";
import {useTranslations} from "next-intl";

interface Props {
  readonly teamIdToName: IdToName;
  readonly matchId: string;
  readonly hands: Hand[];
  readonly round: string;
}

export default function RoundResultFormEdit({
  teamIdToName,
  matchId,
  hands,
  round,
}: Props) {
  const router = useRouter();
  const t = useTranslations("match");

  const [values, setValues] = useState(() => toRoundFormValues(hands));
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState<"success" | "error">("success");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetch("/api/updateResult", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({...toRequestValues(values), matchId, round}),
    })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${await response.text()}`);
          }
          setSnackbarMessage(t("resultUpdated"));
          setSnackbarSeverity("success");
          setSnackbarOpen(true);
          setTimeout(() => {
            router.push(`/match/${matchId}/edit`);
          }, 1000);
        })
        .catch((error: unknown) => {
          setSnackbarMessage(t("resultUpdateFailed"));
          setSnackbarSeverity("error");
          setSnackbarOpen(true);
          console.error("Error:", error);
        });
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  return (
      <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{mt: 3}}
      >
        <RoundResultFields teamIdToName={teamIdToName} values={values} onChange={setValues}/>
        <Button
            type="submit"
            variant="contained"
            sx={{mt: 2}}
            disabled={!isRoundComplete(values, teamIdToName)}
        >
          {t("updateResult")}
        </Button>
        <Snackbar
            open={snackbarOpen}
            autoHideDuration={6000}
            onClose={handleSnackbarClose}
        >
          <Alert
              onClose={handleSnackbarClose}
              severity={snackbarSeverity}
              sx={{width: '100%'}}
          >
            {snackbarMessage}
          </Alert>
        </Snackbar>
      </Box>
  );
}
