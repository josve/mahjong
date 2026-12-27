import React from "react";
import {Box, Checkbox, FormControl, FormControlLabel, InputLabel, MenuItem, Select} from "@mui/material";
import {useTranslations} from "next-intl";
import {Combo, ComboId, isEmptyCombo} from "@/lib/handScore";

interface Props {
    /** The combination's place in the hand, counted from 1. */
    readonly number: number;
    /** The choices, in groups with a divider between them. */
    readonly options: readonly ComboId[][];
    readonly combo: Combo;
    readonly points: number;
    readonly onChange: React.Dispatch<Combo>;
}

/** One combination of the hand: which one it is, whether it is hidden, and its points. */
export default function ComboRow({number, options, combo, points, onChange}: Props) {
    const t = useTranslations("scoreCalculator");
    const id = React.useId();
    const label = t("combination", {number});

    return (
        <Box className="score-calculator-row"
             sx={{
                 background: isEmptyCombo(combo) ? "var(--score-not-selected-background)" : "var(--score-selected-background)",
             }}>
            <FormControl sx={{width: "280px", margin: "10px"}}>
                <InputLabel id={id}>{label}</InputLabel>
                <Select value={combo.name}
                        labelId={id}
                        label={label}
                        onChange={(event) => {
                            onChange({...combo, name: event.target.value});
                        }}>
                    {options.flatMap((group, groupIndex) => [
                        groupIndex > 0 && <MenuItem key={`divider-${group[0]}`} disabled>------</MenuItem>,
                        ...group.map((option) => (
                            <MenuItem key={option} value={option}>{t(`combos.${option}`)}</MenuItem>
                        )),
                    ])}
                </Select>
            </FormControl>
            <FormControlLabel
                control={<Checkbox checked={combo.isHidden}
                                   onChange={(event) => {
                                       onChange({...combo, isHidden: event.target.checked});
                                   }}/>}
                label={t("hidden")}/>
            {points > 0 && <span className="score">{t("points", {score: points})}</span>}
        </Box>
    );
}
