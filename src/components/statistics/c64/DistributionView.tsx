import React, {useCallback, useMemo, useState} from "react";
import {Distribution, distribution} from "@/lib/distribution";
import {useTranslations} from "next-intl";
import Choice from "./Choice";
import PixelCanvas, {CHAR, Pen} from "./PixelCanvas";
import {C64} from "./palette";
import {ViewProps} from "./types";
import styles from "./c64.module.css";

const LANE = 28;
const MARGIN = 4;

const format = new Intl.NumberFormat("sv-SE", {maximumFractionDigits: 1}).format;

export default function DistributionView({players, colors}: ViewProps) {
    const t = useTranslations("statistics.boxPlot");
    const tC64 = useTranslations("statisticsC64");
    const [kind, setKind] = useState<"hands" | "scores">("hands");
    const [teamGames, setTeamGames] = useState(true);
    const [selected, setSelected] = useState<number | null>(null);

    const rows = useMemo(() => players
        .map(data => distribution(data, kind === "hands" ?
            (teamGames ? data.allHands : data.allHandsNoTeams) :
            (teamGames ? data.allScores : data.allScoresNoTeams)))
        .filter((item): item is Distribution => item !== undefined)
        .sort((a, b) => b.median - a.median || b.mean - a.mean), [players, kind, teamGames]);

    const draw = useCallback((pen: Pen) => {
        if (rows.length === 0) {
            return;
        }
        const min = Math.min(...rows.map(item => item.min));
        const max = Math.max(...rows.map(item => item.max));
        const x = (value: number) => Math.round(MARGIN + (max > min ? (value - min) / (max - min) : 0.5) * (pen.width - 2 * MARGIN));

        rows.forEach((item, i) => {
            const top = i * LANE;
            const y = top + 17;
            const color = colors[item.data.id];
            pen.text(item.data.name, 0, top, selected === i ? C64.white : color);
            pen.dots(0, y, pen.width, 4, C64.darkGrey);
            for (const [value] of item.outliers) {
                pen.rect(x(value) - 1, y - 1, 2, 2, color);
            }
            pen.rect(x(item.low), y, x(item.high) - x(item.low) + 1, 1, color);
            pen.rect(x(item.low), y - 3, 1, 7, color);
            pen.rect(x(item.high), y - 3, 1, 7, color);
            pen.rect(x(item.q1), y - 5, x(item.q3) - x(item.q1) + 1, 11, color);
            pen.rect(x(item.median), y - 5, 2, 11, C64.black);
            pen.rect(x(item.mean) - 1, y - 1, 3, 3, C64.white);
        });

        const end = format(max);
        pen.text(format(min), 0, pen.height - 8, C64.grey);
        pen.text(end, pen.width - end.length * CHAR, pen.height - 8, C64.grey);
    }, [rows, colors, selected]);

    const item = selected === null ? undefined : rows[selected];

    return (
        <>
            <div className={styles.controls}>
                <Choice
                    value={kind}
                    onChange={setKind}
                    options={[{value: "hands", label: t("hands")}, {value: "scores", label: t("scores")}]}
                />
                <label className={styles.checkbox}>
                    <input type="checkbox" checked={teamGames} onChange={(event) => setTeamGames(event.target.checked)}/>
                    {t("includeTeamGames")}
                </label>
            </div>
            <p className={styles.status} aria-live="polite">
                {item ? (
                    <>
                        <span style={{color: colors[item.data.id]}}>{item.data.name}</span>{" "}
                        {([["min", item.min], ["median", item.median], ["mean", item.mean], ["max", item.max]] as const)
                            .map(([key, value]) => `${t(key)} ${format(value)}`).join("  ")}
                    </>
                ) : tC64("distributionHint")}
            </p>
            {rows.length === 0 ? <p>{tC64("noData")}</p> : (
                <PixelCanvas
                    height={rows.length * LANE + 12}
                    draw={draw}
                    label={t(kind)}
                    onPoint={(point) => {
                        const row = point ? Math.floor(point.y / LANE) : -1;
                        setSelected(rows[row] ? row : null);
                    }}
                />
            )}
            <p className={styles.note}>{tC64("distributionNote")}</p>
        </>
    );
}
