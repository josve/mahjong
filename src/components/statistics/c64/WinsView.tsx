import React, {useState} from "react";
import {PlayerData} from "@/lib/statistics";
import {useTranslations} from "next-intl";
import Choice from "./Choice";
import {ViewProps} from "./types";
import styles from "./c64.module.css";

const countFormat = new Intl.NumberFormat("sv-SE");
const rateFormat = new Intl.NumberFormat("sv-SE", {style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1});

const winRate = (data: PlayerData) => data.numRounds > 0 ? data.wins / data.numRounds : 0;

export default function WinsView({players, colors}: ViewProps) {
    const t = useTranslations("statistics");
    const [mode, setMode] = useState<"count" | "rate">("count");

    const valueOf = (data: PlayerData) => mode === "rate" ? winRate(data) : data.wins;
    const format = mode === "rate" ? rateFormat : countFormat;
    const sorted = [...players].sort((a, b) => valueOf(b) - valueOf(a));
    const max = Math.max(...sorted.map(valueOf)) || 1;

    return (
        <>
            <Choice
                value={mode}
                onChange={setMode}
                options={[
                    {value: "count", label: t("mahjongWinValues.count")},
                    {value: "rate", label: t("mahjongWinValues.rate")},
                ]}
            />
            <h2 className={styles.rainbow}>{t(mode === "rate" ? "mahjongWinRateTitle" : "mahjongWinsTitle")}</h2>
            <ol className={styles.bars}>
                {sorted.map(data => (
                    <li key={data.id} title={t("mahjongWinsTooltip", {
                        wins: countFormat.format(data.wins),
                        rounds: countFormat.format(data.numRounds),
                        rate: rateFormat.format(winRate(data)),
                    })}>
                        <span className={styles.name} style={{color: colors[data.id]}}>{data.name}</span>
                        <span className={styles.barTrack}>
                            <span className={styles.bar} style={{
                                width: `${valueOf(data) / max * 100}%`,
                                backgroundColor: colors[data.id],
                            }}/>
                        </span>
                        <span className={styles.value}>{format.format(valueOf(data))}</span>
                    </li>
                ))}
            </ol>
            {mode === "rate" && sorted.length > 0 && (
                <p className={styles.note}>
                    {t("average")} {rateFormat.format(sorted.reduce((sum, data) => sum + winRate(data), 0) / sorted.length)}
                </p>
            )}
        </>
    );
}
