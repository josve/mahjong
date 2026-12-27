import React from "react";
import {Box, FormControl, InputLabel, MenuItem, Select, TextField} from "@mui/material";
import {useTranslations} from "next-intl";
import {RoundFormValues} from "@/lib/roundForm";
import {IdToName} from "@/types/db";

/** The value of the winner menu before a choice is made; an empty value means that nobody won. */
const NOT_CHOSEN = "-1";

interface Props {
  readonly teamIdToName: IdToName;
  readonly values: RoundFormValues;
  readonly onChange: React.Dispatch<RoundFormValues>;
}

/** The scores, east and winner of a round, for the forms that add and correct one. */
export default function RoundResultFields({teamIdToName, values, onChange}: Props) {
  const t = useTranslations("match");
  const id = React.useId();
  const teams = Object.entries(teamIdToName);
  const teamItems = teams.map(([teamId, teamName]) => (
      <MenuItem key={teamId} value={teamId}>{teamName}</MenuItem>
  ));

  return (
      <>
        <Box sx={{display: "flex", gap: 2, flexWrap: "wrap"}}>
          {teams.map(([teamId, teamName]) => (
              <TextField
                  key={teamId}
                  label={t("scoreFor", {team: teamName})}
                  type="number"
                  value={values.scores.get(teamId) ?? ""}
                  onChange={(e) => {
                    onChange({...values, scores: new Map(values.scores).set(teamId, e.target.value)});
                  }}
                  margin="normal"
                  sx={{flex: "1 1 200px"}}
              />
          ))}
        </Box>
        <Box sx={{display: "grid", gap: 2, gridTemplateColumns: "1fr 1fr", marginTop: 2}}>
          <FormControl fullWidth>
            <InputLabel id={`${id}-east`}>{t("east")}</InputLabel>
            <Select
                labelId={`${id}-east`}
                label={t("east")}
                value={values.eastTeam}
                onChange={(e) => {
                  onChange({...values, eastTeam: e.target.value});
                }}
            >
              <MenuItem value="">{t("selectEast")}</MenuItem>
              {teamItems}
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel id={`${id}-winner`} shrink>{t("winner")}</InputLabel>
            <Select
                labelId={`${id}-winner`}
                label={t("winner")}
                displayEmpty
                notched
                value={values.winner ?? NOT_CHOSEN}
                onChange={(e) => {
                  onChange({...values, winner: e.target.value});
                }}
            >
              {values.winner === null && <MenuItem value={NOT_CHOSEN} disabled>{t("selectWinner")}</MenuItem>}
              <MenuItem value="">{t("noWinner")}</MenuItem>
              {teamItems}
            </Select>
          </FormControl>
        </Box>
      </>
  );
}
