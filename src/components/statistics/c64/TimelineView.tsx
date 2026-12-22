import React, {useCallback, useMemo, useState} from "react";
import {PlayerData} from "@/lib/statistics";
import {useTranslations} from "next-intl";
import PixelCanvas, {CHAR, Pen} from "./PixelCanvas";
import {C64} from "./palette";
import {ViewProps} from "./types";
import styles from "./c64.module.css";

const LANE = 28;
const MARGIN = 8;
const MIN_RADIUS = 2;
const MAX_RADIUS = 6;
const TOP_COUNT = 5;

interface TimelineEvent {
    gameIndex: number;
    isTeam: boolean;
    /** The hand or the deficit. */
    value: number;
}

interface Row {
    data: PlayerData;
    events: TimelineEvent[];
}

interface TimelineProps extends ViewProps {
    readonly title: string;
    readonly note: string;
    readonly eventsOf: (data: PlayerData) => TimelineEvent[];
    /** Size of an event, 0-1. */
    readonly sizeOf: (value: number, max: number) => number;
    readonly describe: (event: TimelineEvent, date: string) => string;
}

/** A lane per player with a dot for each event. Events in a team are drawn as rings. */
function Timeline({stats, players, includeTeams, colors, title, note, eventsOf, sizeOf, describe}: TimelineProps) {
    const t = useTranslations("statisticsC64");
    const [selected, setSelected] = useState<{ row: Row, event: TimelineEvent } | null>(null);

    const rows = useMemo(() => players
        .map((data): Row => ({
            data,
            // With teams shown, a player's team events are shown on the team's own row instead.
            events: eventsOf(data).filter(event => !includeTeams || !event.isTeam || !data.isPlayer()),
        }))
        .sort((a, b) => b.events.length - a.events.length), [players, includeTeams, eventsOf]);

    const times = useMemo(() => stats.labels.map(label => Date.parse(label)), [stats]);
    const first = times[0];
    const last = times[times.length - 1];

    const xOf = useCallback((event: TimelineEvent, width: number) => {
        const share = last > first ? (times[event.gameIndex] - first) / (last - first) : 0.5;
        return MARGIN + share * (width - 2 * MARGIN);
    }, [times, first, last]);

    const height = rows.length * LANE + 12;

    const draw = useCallback((pen: Pen) => {
        const max = Math.max(1, ...rows.flatMap(({events}) => events.map(event => event.value)));
        rows.forEach(({data, events}, i) => {
            const y = i * LANE;
            const color = colors[data.id];
            pen.text(data.name, 0, y, color);
            pen.text(String(events.length), (data.name.length + 1) * CHAR, y, C64.grey);
            pen.dots(0, y + 17, pen.width, 4, C64.darkGrey);
            for (const event of events) {
                const radius = Math.round(MIN_RADIUS + sizeOf(event.value, max) * (MAX_RADIUS - MIN_RADIUS));
                const x = xOf(event, pen.width);
                if (selected?.event === event) {
                    pen.disc(x, y + 17, radius + 1, C64.white);
                }
                pen.disc(x, y + 17, radius, color);
                if (event.isTeam) {
                    pen.disc(x, y + 17, Math.max(0, radius - 2), C64.black);
                }
            }
        });
        if (stats.labels.length > 0) {
            const end = stats.labels[stats.labels.length - 1];
            pen.text(stats.labels[0], 0, pen.height - 8, C64.grey);
            pen.text(end, pen.width - end.length * CHAR, pen.height - 8, C64.grey);
        }
    }, [rows, colors, sizeOf, xOf, selected, stats]);

    const handlePoint = (point: { x: number, y: number, width: number } | null) => {
        const row = point && rows[Math.floor(point.y / LANE)];
        if (!row || row.events.length === 0) {
            setSelected(null);
            return;
        }
        const event = row.events.reduce((best, other) =>
            Math.abs(xOf(other, point.width) - point.x) < Math.abs(xOf(best, point.width) - point.x) ? other : best);
        setSelected(current => current?.event === event ? current : {row, event});
    };

    return (
        <>
            <h2 className={styles.rainbow}>{title}</h2>
            <p className={styles.status} aria-live="polite">
                {selected ? (
                    <>
                        <span style={{color: colors[selected.row.data.id]}}>{selected.row.data.name}</span>{" "}
                        {describe(selected.event, stats.labels[selected.event.gameIndex])}
                    </>
                ) : t("timelineHint")}
            </p>
            <PixelCanvas height={height} draw={draw} label={title} onPoint={handlePoint}/>
            <p className={styles.note}>{note}</p>
        </>
    );
}

const highRollersOf = (data: PlayerData) => data.highRollers.map(item => ({...item, value: item.hand}));
/** Limit hands (300) and above get the largest dots. */
const highRollerSize = (hand: number) => Math.min(Math.max((hand - 100) / 200, 0), 1);

export function HighRollerView(props: ViewProps) {
    const t = useTranslations("statistics");
    return <Timeline
        {...props}
        title={t("highRollerTitle")}
        note={t("highRollerTeamNote")}
        eventsOf={highRollersOf}
        sizeOf={highRollerSize}
        describe={(event, date) => t(event.isTeam ? "highRollerTeamTooltip" : "highRollerTooltip", {date, hand: event.value})}
    />;
}

const countFormat = new Intl.NumberFormat("sv-SE");
const comebacksOf = (data: PlayerData) => data.comebackGames.map(item => ({...item, value: item.deficit}));
const comebackSize = (deficit: number, max: number) => Math.sqrt(deficit / max);

export function ComebackView(props: ViewProps) {
    const t = useTranslations("statistics.comeback");
    const {stats, players, includeTeams, colors} = props;

    const biggest = players
        .flatMap(data => comebacksOf(data).map(comeback => ({data, comeback})))
        .filter(({data, comeback}) => !includeTeams || !comeback.isTeam || !data.isPlayer())
        .sort((a, b) => b.comeback.deficit - a.comeback.deficit)
        .slice(0, TOP_COUNT);

    return (
        <>
            <p className={styles.note}>{t("title")} {t("description")}</p>
            {biggest.length === 0 ? <p>{t("none")}</p> : (
                <>
                    <h2 className={styles.rainbow}>{t("biggest")}</h2>
                    <ol className={styles.ranked}>
                        {biggest.map(({data, comeback}, i) => (
                            <li key={`${data.id}-${comeback.comebackIndex}`}>
                                <span style={{color: colors[data.id]}}>{i + 1}.{data.name}</span>
                                <span>{countFormat.format(comeback.deficit)}</span>
                                <span className={styles.dim}>{stats.labels[comeback.gameIndex]}</span>
                            </li>
                        ))}
                    </ol>
                    <Timeline
                        {...props}
                        title={t("timelineTitle")}
                        note={t("footnote")}
                        eventsOf={comebacksOf}
                        sizeOf={comebackSize}
                        describe={(event, date) =>
                            t(event.isTeam ? "teamTooltip" : "tooltip", {date, deficit: countFormat.format(event.value)})}
                    />
                </>
            )}
        </>
    );
}
