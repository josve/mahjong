"use client"
import React, {useState} from "react";
import {Box, Checkbox, FormControlLabel, Slider, Typography} from "@mui/material";
import {useTranslations} from "next-intl";
import ComboRow from "@/components/scoreCalculator/ComboRow";
import ScoreLines from "@/components/scoreCalculator/ScoreLines";
import {LIMIT_HAND} from "@/lib/gameRules";
import {calculateHand, Combo, ComboId, EMPTY_HAND, HandInput} from "@/lib/handScore";

/** The choices for the four sets, in menu order; null is a divider. */
const SET_OPTIONS: readonly (ComboId | null)[] = [
    "none", null,
    "chow", null,
    "pungLow", "pungHigh", "pungOtherWind", "pungOwnWind", "pungDragons", null,
    "kongLow", "kongHigh", "kongOtherWind", "kongOwnWind", "kongDragons",
];
const PAIR_OPTIONS: readonly (ComboId | null)[] = ["noPair", null, "otherPair", "pairDragons", "pairOwnWind"];
const NUMBER_OF_SETS = 4;

export default function ScoreCalculatorPage() {
    const t = useTranslations("scoreCalculator");
    const [hand, setHand] = useState(EMPTY_HAND);
    const score = calculateHand(hand);

    const change = (changes: Partial<HandInput>) => {
        setHand((current) => ({...current, ...changes}));
    };
    const changeCombo = (changedIndex: number, changed: Combo) => {
        change({combos: hand.combos.map((combo, index) => index === changedIndex ? changed : combo)});
    };

    return (
        <Box>
            <h1 style={{paddingBottom: "20px"}}>
                {t("title")}
            </h1>
            <Box sx={{marginBottom: "25px"}}>
                <Typography variant="h6">{t("hand")}</Typography>
                <Box className="score-calculator-row">
                    <Slider value={hand.flowers}
                            onChange={(_event, flowers) => {
                                change({flowers: Number(flowers)});
                            }}
                            min={0}
                            max={8}
                            sx={{
                                width: "250px",
                                marginLeft: "20px",
                                marginRight: "15px"
                            }}/>
                    <Typography style={{
                        marginLeft: "10px",
                        fontSize: "1.5em",
                        color: "var(--header-color)"
                    }}>{t("flowers", {count: hand.flowers})}</Typography>
                    {score.flowerPoints > 0 &&
                        <span className="score">{t("points", {score: score.flowerPoints})}</span>}
                </Box>
                {hand.combos.map((combo, index) => (
                    <ComboRow key={`combo-${index}`}
                              number={index + 1}
                              options={index < NUMBER_OF_SETS ? SET_OPTIONS : PAIR_OPTIONS}
                              combo={combo}
                              points={score.comboPoints[index]}
                              onChange={(changed) => {
                                  changeCombo(index, changed);
                              }}/>
                ))}
            </Box>
            <ScoreLines lines={score.mahjongPoints} unit="points"/>
            {score.isMahjong &&
                <Box className="score-calculator-row-small">
                    <HandCheckbox label={t("selfTouchCheckbox")} checked={hand.isSelfTouch}
                                  onChange={(isSelfTouch) => {
                                      change({isSelfTouch});
                                  }}/>
                </Box>}
            <Box sx={{marginBottom: "25px"}}>
                <Typography variant="h6">{t("multipliers")}</Typography>
            </Box>
            {score.isMahjong &&
                <Box className="score-calculator-row-small">
                    <HandCheckbox label={t("fullChowCheckbox")} checked={hand.isFullChow}
                                  onChange={(isFullChow) => {
                                      change({isFullChow});
                                  }}/>
                    <HandCheckbox label={t("halfFlushCheckbox")} checked={hand.isHalfFlush}
                                  onChange={(isHalfFlush) => {
                                      change({isHalfFlush});
                                  }}/>
                    <HandCheckbox label={t("fullFlushCheckbox")} checked={hand.isFullFlush}
                                  onChange={(isFullFlush) => {
                                      change({isFullFlush});
                                  }}/>
                </Box>}
            <ScoreLines lines={score.mahjongMultipliers} unit="multiplier"/>
            <ScoreLines lines={score.multipliers} unit="multiplier"/>

            <Box className="score-calculator-row-small">
                <Typography variant="h6">{t("total")}</Typography>
                <span className="score">
                    {t(score.total >= LIMIT_HAND ? "limitHand" : "points", {score: score.total})}
                </span>
            </Box>
            <p style={{marginTop: "20px", fontStyle: "italic"}}>
                {t("footnote")}
            </p>
        </Box>
    );
}

interface HandCheckboxProps {
    readonly label: string;
    readonly checked: boolean;
    readonly onChange: React.Dispatch<boolean>;
}

function HandCheckbox({label, checked, onChange}: HandCheckboxProps) {
    return (
        <FormControlLabel
            control={<Checkbox checked={checked}
                               onChange={(event) => {
                                   onChange(event.target.checked);
                               }}/>}
            label={label}/>
    );
}
