import React, {useCallback, useMemo, useState} from "react";
import {computeScoreMetric, SCORE_METRIC_INFO, SCORE_METRICS, ScoreMetric} from "@/lib/scoreMetrics";
import {useTranslations} from "next-intl";
import PixelCanvas, {CHAR, Pen} from "./PixelCanvas";
import {C64} from "./palette";
import {ViewProps} from "./types";
import styles from "./c64.module.css";

const HEIGHT = 176;
const TOP = 4;
const BOTTOM = 160;
/** Matches closer together than this are drawn without markers. */
const MIN_MARKER_DISTANCE = 6;

/** Round numbers covering the range, e.g. -2000, 0 and 2000. */
const createTicks = (min: number, max: number, wholeNumbers: boolean) => {
    const range = max - min || Math.abs(max) || 1;
    const magnitude = 10 ** Math.floor(Math.log10(range / 5));
    let step = [1, 2, 5, 10].map(factor => factor * magnitude).find(size => range / size <= 6)!;
    if (wholeNumbers) {
        step = Math.max(1, Math.round(step));
    }
    const first = Math.floor(min / step);
    const last = Math.max(first + 1, Math.ceil(max / step));
    return Array.from({length: last - first + 1}, (_, i) => (first + i) * step);
};

const shortDate = (label: string, withYear: boolean) => {
    const [year, month, day] = label.split("-");
    return withYear ? `${year}-${month}` : `${Number(day)}/${Number(month)}`;
};

export default function ScoresView({stats, players, colors}: ViewProps) {
    const t = useTranslations("statistics.scoreMetrics");
    const tC64 = useTranslations("statisticsC64");
    const [metric, setMetric] = useState<ScoreMetric>("total");
    const [hovered, setHovered] = useState<number | null>(null);
    const {format, lowerIsBetter, referenceLine, step} = SCORE_METRIC_INFO[metric];

    const values = useMemo(() => computeScoreMetric(stats, players, metric), [stats, players, metric]);
    const labels = stats.labels;
    const lastIndex = labels.length - 1;
    const index = hovered === null ? lastIndex : Math.min(hovered, lastIndex);

    const ticks = useMemo(() => {
        const all = values.flat().filter((value): value is number => value !== null);
        return all.length === 0 ? [] : createTicks(Math.min(...all), Math.max(...all), metric === "standing");
    }, [values, metric]);
    const left = Math.max(0, ...ticks.map(tick => format(tick).length)) * CHAR + 4;

    // The high score list follows the pointer, so it shows the standings at any point in time.
    const ranking = players
        .map((player, i) => ({player, value: values[i].slice(0, index + 1).findLast(value => value !== null) ?? null}))
        .sort((a, b) => {
            if (a.value === null || b.value === null) {
                return Number(a.value === null) - Number(b.value === null);
            }
            return lowerIsBetter ? a.value - b.value : b.value - a.value;
        });

    const draw = useCallback((pen: Pen) => {
        if (ticks.length === 0) {
            return;
        }
        const min = ticks[0];
        const max = ticks[ticks.length - 1];
        const width = pen.width - left - 4;
        const x = (i: number) => left + (lastIndex > 0 ? i / lastIndex : 0.5) * width;
        const y = (value: number) => {
            const share = (value - min) / (max - min);
            return TOP + (lowerIsBetter ? share : 1 - share) * (BOTTOM - TOP);
        };

        for (const tick of ticks) {
            const label = format(tick);
            pen.text(label, left - 4 - label.length * CHAR, y(tick) - 3, C64.grey);
            pen.dots(left, y(tick), width, 4, C64.darkGrey);
        }
        if (referenceLine !== undefined && referenceLine >= min && referenceLine <= max) {
            pen.rect(left, y(referenceLine), width, 1, C64.grey);
        }
        if (hovered !== null) {
            pen.rect(x(index), TOP, 1, BOTTOM - TOP, C64.white);
        }

        const markers = lastIndex === 0 || width / lastIndex >= MIN_MARKER_DISTANCE;
        players.forEach((player, p) => {
            const points = values[p].flatMap((value, i) => value === null ? [] : [[x(i), y(value)]]);
            points.slice(1).forEach(([x1, y1], i) => {
                const [x0, y0] = points[i];
                if (step) {
                    pen.line(x0, y0, x1, y0, colors[player.id]);
                    pen.line(x1, y0, x1, y1, colors[player.id]);
                } else {
                    pen.line(x0, y0, x1, y1, colors[player.id]);
                }
            });
            if (markers) {
                for (const [px, py] of points) {
                    pen.rect(Math.round(px) - 1, Math.round(py) - 1, 4, 4, colors[player.id]);
                    pen.rect(px, py, 2, 2, C64.white);
                }
            }
        });

        const withYear = labels[0].slice(0, 4) !== labels[lastIndex].slice(0, 4);
        const lastLabel = shortDate(labels[lastIndex], withYear);
        pen.text(shortDate(labels[0], withYear), left, BOTTOM + 8, C64.grey);
        if (lastIndex > 0) {
            pen.text(lastLabel, pen.width - lastLabel.length * CHAR, BOTTOM + 8, C64.grey);
        }
    }, [ticks, left, lastIndex, lowerIsBetter, format, referenceLine, hovered, index, players, values, step, colors, labels]);

    return (
        <>
            <div className={styles.controls}>
                <select
                    className={styles.select}
                    aria-label={t("label")}
                    value={metric}
                    onChange={(event) => setMetric(event.target.value as ScoreMetric)}>
                    {SCORE_METRICS.map(item => <option key={item} value={item}>{t(item)}</option>)}
                </select>
            </div>
            <p className={styles.note}>{t(`descriptions.${metric}`)}</p>
            <div className={styles.scores}>
                <PixelCanvas
                    height={HEIGHT}
                    draw={draw}
                    label={t(metric)}
                    onPoint={(point) => setHovered(point && Math.min(lastIndex, Math.max(0,
                        Math.round((point.x - left) / (point.width - left - 4) * lastIndex))))}
                />
                <div>
                    <h2 className={styles.rainbow}>{hovered === null ? tC64("hiScore") : labels[index]}</h2>
                    <ol className={styles.hiScore}>
                        {ranking.map(({player, value}, i) => (
                            <li key={player.id}>
                                <span className={styles.name} style={{color: colors[player.id]}}>{i + 1}.{player.name}</span>
                                <span className={styles.value}>{value === null ? "-" : format(value)}</span>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </>
    );
}
