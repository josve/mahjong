"use client";

import React, { useState } from "react";
import {TextField, Button, Box, FormControl, InputLabel, Select, MenuItem, Alert} from "@mui/material";
import {AddResultResponse} from "@/types/api";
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
  const [formData, setFormData] = useState<{ [key: string]: any }>({
    scores: {},
    eastTeam: "",
    winner: "-1",
  });
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleScoreChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, teamId: string) => {
    const {value} = e.target;
    setFormData((prevData) => ({
      ...prevData,
      scores: {
        ...prevData.scores,
        [teamId]: value,
      },
    }));
  };

  const handleEastTeamChange = (e: any) => {
    setFormData((prevData) => ({
      ...prevData,
      eastTeam: e.target.value,
    }));
  };

  const handleWinnerChange = (e: any) => {
    setFormData((prevData) => ({
      ...prevData,
      winner: e.target.value,
    }));
  };
  const isFormValid = () => {
    const allScoresEntered = Object.entries(teamIdToName).every(([teamId, teamName]) => (
        formData.scores[teamId] && formData.scores[teamName] != "" &&
        formData.scores[teamId] !== undefined &&
        formData.scores[teamId] !== null &&
        Number(formData.scores[teamId]) % 2 == 0
    ));

    const eastTeamSelected = formData.eastTeam !== "";
    const winnerSelected = String(formData.winner) !== "-1";
    return allScoresEntered && eastTeamSelected && winnerSelected;
  };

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
      body: JSON.stringify({...formData, matchId, round}),
    })
        .then(async (response) => {
          if (response.status === 409) {
            // The round is already registered: reload to show it.
            window.location.reload();
            return null;
          }
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${await response.text()}`);
          }
          return response.json();
        })
        .then((data: AddResultResponse | null) => {
          if (!data) {
            return;
          }
          setFormData({
            scores: {},
            eastTeam: "",
            winner: "-1",
          });
          window.location.reload();
        })
        .catch((error) => {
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
        <Box sx={{display: "flex", gap: 2, flexWrap: "wrap"}}>
          {Object.entries(teamIdToName).map(([teamId, teamName]) => (
              <TextField
                  key={teamId}
                  label={t("scoreFor", {team: teamName})}
                  type="number"
                  value={formData.scores[teamId] || ""}
                  onChange={(e) => handleScoreChange(e, teamId)}
                  margin="normal"
                  sx={{flex: "1 1 200px"}}
              />
          ))}
        </Box>
        <Box sx={{display: "grid", gap: 2, gridTemplateColumns: "1fr 1fr", flexWrap: "wrap", marginTop: 2}}>
          <FormControl fullWidth>
            <InputLabel id="east-label">{t("east")}</InputLabel>
            <Select
                labelId="east-label"
                id="east-select"
                label={t("east")}
                value={formData.eastTeam}
                onChange={handleEastTeamChange}
            >
              <MenuItem value="">{t("selectEast")}</MenuItem>
              {Object.entries(teamIdToName).map(([teamId, teamName]) => (
                  <MenuItem
                      key={teamId}
                      value={teamId}
                  >
                    {teamName}
                  </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id="winner-label">{t("winner")}</InputLabel>
            <Select
                labelId="winner-label"
                id="winner-select"
                label={t("winner")}
                value={formData.winner}
                onChange={handleWinnerChange}
            >
              <MenuItem value="-1">{t("selectWinner")}</MenuItem>
              <MenuItem value="">{t("noWinner")}</MenuItem>
              {Object.entries(teamIdToName).map(([teamId, teamName]) => (
                  <MenuItem
                      key={teamId}
                      value={teamId}
                  >
                    {teamName}
                  </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        {error && <Alert severity="error" sx={{mt: 2}}>{t("resultAddFailed")}</Alert>}
        <Button
            type="submit"
            variant="contained"
            className="button match-add-result-button"
            disabled={submitting || !isFormValid()}
        >
          {t("addResult")}
        </Button>
      </Box>
  );
}
