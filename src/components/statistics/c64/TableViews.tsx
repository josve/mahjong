import React, {useState} from "react";
import {PlayerData} from "@/lib/statistics";
import {HAND_BADGES, HandBadgeLabelKey} from "@/components/match/HandBadges";
import {useTranslations} from "next-intl";
import Choice from "./Choice";
import SortTable, {SortColumn} from "./SortTable";
import {C64} from "./palette";
import {ViewProps} from "./types";
import styles from "./c64.module.css";

const integerFormat = new Intl.NumberFormat("sv-SE").format;
const decimalFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 1, maximumFractionDigits: 1}).format;
const twoDecimalFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 2, maximumFractionDigits: 2}).format;
const rateFormat = new Intl.NumberFormat("sv-SE", {style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1}).format;

export function AverageView({players, colors}: ViewProps) {
    const t = useTranslations("statisticsC64");
    const columns: SortColumn[] = [
        {id: "average", label: t("columns.average"), value: player => player.averageHand, format: decimalFormat},
        {id: "averageWin", label: t("columns.averageWin"), value: player => player.averageWinningHand, format: decimalFormat},
        {id: "best", label: t("columns.best"), value: player => player.bestHand, format: integerFormat},
        {id: "rounds", label: t("columns.rounds"), value: player => player.numRounds, format: integerFormat},
    ];
    return (
        <>
            <h2 className={styles.rainbow}>{t("averageHiScore")}</h2>
            <SortTable players={players} colors={colors} columns={columns} initialSort="average"/>
            <p className={styles.note}>{t("averageNote")}</p>
        </>
    );
}

/** Without the space before %, so that all winds fit on the screen. */
const shortRateFormat = (value: number) => rateFormat(value).replace(/\s/g, "");

/** In the order the winds are played. */
const WINDS = ["E", "S", "W", "N"] as const;
/** Differences from the player's own win rate smaller than this are not coloured. */
const NOTABLE_DIFFERENCE = 0.01;

const rate = (wins: number, rounds: number) => rounds > 0 ? wins / rounds : null;
const total = (record: PlayerData["windWins"]) => WINDS.reduce((sum, wind) => sum + record[wind], 0);

export function WindView({players, colors}: ViewProps) {
    const t = useTranslations();
    const totalRate = (player: PlayerData) => rate(total(player.windWins), total(player.windHands));
    const withRounds = players.filter(player => totalRate(player) !== null);

    const columns: SortColumn[] = [
        ...WINDS.map((wind): SortColumn => ({
            id: wind,
            label: t(`common.winds.${wind}`),
            value: player => rate(player.windWins[wind], player.windHands[wind]),
            format: shortRateFormat,
            detail: player => `${player.windWins[wind]}/${player.windHands[wind]}`,
            color: player => {
                const windRate = rate(player.windWins[wind], player.windHands[wind]);
                const difference = windRate === null ? 0 : windRate - totalRate(player)!;
                if (Math.abs(difference) < NOTABLE_DIFFERENCE) {
                    return C64.lightGrey;
                }
                return difference > 0 ? C64.lightGreen : C64.lightRed;
            },
        })),
        {
            id: "total",
            label: t("common.total"),
            value: totalRate,
            format: shortRateFormat,
            detail: player => `${total(player.windWins)}/${total(player.windHands)}`,
        },
    ];
    return (
        <>
            <h2 className={styles.rainbow}>{t("statistics.wind.title")}</h2>
            {withRounds.length === 0 ? <p>{t("statistics.wind.noData")}</p> :
                <SortTable players={withRounds} colors={colors} columns={columns} initialSort="total"/>}
            <p className={styles.note}>{t("statisticsC64.windNote")}</p>
        </>
    );
}

/** Column headers for badges whose label depends on the hand. */
const DYNAMIC_LABELS: { [badgeId: string]: HandBadgeLabelKey } = {
    hogmod: "hogmod",
    storvinnare: "storvinnare",
};

export function BadgesView({players, colors}: ViewProps) {
    const t = useTranslations();
    const [mode, setMode] = useState<"count" | "perGame">("count");

    const column = (id: string, label: string, count: (player: PlayerData) => number): SortColumn => ({
        id,
        label,
        value: player => mode === "count" ? count(player) : player.numGames > 0 ? count(player) / player.numGames : 0,
        format: mode === "count" ? integerFormat : twoDecimalFormat,
        detail: player => player.longestBadgeStreaks[id] === undefined ? undefined :
            t("statistics.longestStreak", {streak: player.longestBadgeStreaks[id]}),
    });
    const columns = [
        column("total", t("common.total"), player =>
            Object.values(player.handBadgeCounts).reduce((sum, count) => sum + count, 0)),
        ...HAND_BADGES.map(badge => {
            const label = typeof badge.label === "string" ? badge.label : DYNAMIC_LABELS[badge.id];
            return column(badge.id, label ? t(`handBadges.${label}`) : badge.id,
                player => player.handBadgeCounts[badge.id] ?? 0);
        }),
    ];
    return (
        <>
            <Choice
                value={mode}
                onChange={setMode}
                options={[
                    {value: "count", label: t("statistics.badgeValues.count")},
                    {value: "perGame", label: t("statistics.badgeValues.perGame")},
                ]}
            />
            <SortTable players={players} colors={colors} columns={columns} initialSort="total"/>
        </>
    );
}
