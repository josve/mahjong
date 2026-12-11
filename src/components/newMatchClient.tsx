"use client";

import React, { useState, useEffect } from "react";
import {
  Autocomplete,
  TextField,
  Button,
  Box,
  Typography,
  Container,
  Alert,
} from "@mui/material";
import { useRouter } from "next/navigation";
import {MatchesResponse, SuggestedTeamsResponse, TeamsResponse} from "@/types/api";
import { useTranslations } from "next-intl";


export default function NewMatchClient() {
  const t = useTranslations("newMatch");
  const [teams, setTeams] = useState<TeamsResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedTeams, setSelectedTeams] = useState<(TeamsResponse | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const [matchName, setMatchName] = useState("");
  const [matchDescription, setMatchDescription] = useState("");
  const router = useRouter();

  useEffect(() => {
    const fetchTeams = async () => {
      const response = await fetch("/api/teams");
      if (!response.ok) {
        console.error(`Error fetching teams: HTTP ${response.status}`, await response.text());
        setError(t("teamsLoadFailed"));
        return;
      }
      const data: TeamsResponse[] = await response.json();
      setTeams(data);

      // Pre-fill the teams with a suggestion based on the latest matches
      try {
        const suggestionResponse = await fetch("/api/suggestedTeams");
        if (!suggestionResponse.ok) {
          return;
        }
        const suggestion: SuggestedTeamsResponse = await suggestionResponse.json();
        const suggestedTeams = suggestion.teamIds.map(
          (id) => data.find((team) => team.id === id) ?? null
        );
        if (suggestedTeams.length === 4 && suggestedTeams.every(Boolean)) {
          setSelectedTeams((current) =>
            current.every((team) => team === null) ? suggestedTeams : current
          );
        }
      } catch (error) {
        console.error("Error fetching suggested teams:", error);
      }
    };
    fetchTeams().catch((error) => {
      console.error("Error fetching teams:", error);
      setError(t("teamsLoadFailed"));
    });
  }, []);

  const handleTeamChange = (index: number, value: TeamsResponse | null) => {
    const newSelectedTeams = [...selectedTeams];
    newSelectedTeams[index] = value;
    setSelectedTeams(newSelectedTeams);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    const teamIds = selectedTeams.map((team) => team?.id).filter(Boolean);
    setError(null);

    try {
      const response = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamIds, matchName, matchDescription }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const data: MatchesResponse = await response.json();
      console.log("Match created successfully:", data);

      // Redirect to the new match page
      router.push(`/match/${data.gameId}`);
    } catch (error) {
      console.error("Error creating match:", error);
      setError(t("createFailed"));
    }
  };

  const getFilteredTeams = (index: number) => {
    return teams.filter((team) => {
      // Check if this team is already selected
      const isTeamSelected = selectedTeams.some(
        (selectedTeam, i) => i !== index && selectedTeam?.id === team.id
      );

      // Check if any player from this team is already selected in another team
      const isPlayerSelected = team.playerIds.some((playerId) =>
        selectedTeams.some(
          (selectedTeam, i) =>
            i !== index && selectedTeam?.playerIds.includes(playerId)
        )
      );

      return !isTeamSelected && !isPlayerSelected;
    });
  };

  const isFormValid = () => {
    return (
      matchName.trim() !== "" &&
      matchDescription.trim() !== "" &&
      selectedTeams.every((team) => team !== null)
    );
  };

  return (
    <Container maxWidth="sm">
      <Box sx={{ my: 4 }}>
        <Typography
          variant="h4"
          component="h1"
          gutterBottom
        >
          {t("title")}
        </Typography>
        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label={t("name")}
            value={matchName}
            onChange={(e) => setMatchName(e.target.value)}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label={t("description")}
            value={matchDescription}
            onChange={(e) => setMatchDescription(e.target.value)}
            margin="normal"
            multiline
            rows={3}
            required
          />
          {selectedTeams.map((team, index) => (
            <Autocomplete
              key={index}
              options={getFilteredTeams(index)}
              getOptionLabel={(option) => option.name}
              renderOption={(props, option) => (
                <li {...props}>
                  <Box>
                    <Typography variant="body1">{option.name}</Typography>
                    <Typography
                      variant="body2"
                    >
                      {option.concatenatedName}
                    </Typography>
                  </Box>
                </li>
              )}
              value={team}
              onChange={(_, newValue) => handleTeamChange(index, newValue)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  fullWidth
                  label={t("team", { number: index + 1 })}
                  margin="normal"
                  required
                />
              )}
            />
          ))}
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
          <Button className="button"
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            disabled={!isFormValid()}
          >
            {t("create")}
          </Button>
        </form>
      </Box>
    </Container>
  );
}
