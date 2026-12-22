"use client";
import React, {useMemo, useState} from "react";
import {MahjongStats} from "@/lib/statistics";
import {filterGames} from "@/lib/statsFilter";
import {StatisticsResponse} from "@/types/api";
import {PeriodType} from "@/types/components";
import {useTranslations} from "next-intl";
import {assignColors} from "./palette";
import {eightBit} from "./font";
import {Scroller, Starfield} from "./effects";
import Choice from "./Choice";
import ScoresView from "./ScoresView";
import WinsView from "./WinsView";
import DistributionView from "./DistributionView";
import {ComebackView, HighRollerView} from "./TimelineView";
import {AverageView, BadgesView, WindView} from "./TableViews";
import {ViewProps} from "./types";
import styles from "./c64.module.css";

const VIEWS = {
    scores: ScoresView,
    mahjong: WinsView,
    highRoller: HighRollerView,
    averageHands: AverageView,
    distribution: DistributionView,
    comeback: ComebackView,
    wind: WindView,
    badges: BadgesView,
} satisfies { [tab: string]: React.ComponentType<ViewProps> };

type TabId = keyof typeof VIEWS;
const TABS = Object.keys(VIEWS) as TabId[];

const integerFormat = new Intl.NumberFormat("sv-SE", {maximumFractionDigits: 0}).format;
const decimalFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 1, maximumFractionDigits: 1}).format;

interface Props {
    readonly data: StatisticsResponse;
}

/** The statistics page as a C64 demo. Same numbers as StatisticsPageClient, on a hidden URL. */
export default function C64StatisticsPage({data}: Props) {
    const t = useTranslations("statistics");
    const tC64 = useTranslations("statisticsC64");
    const [tab, setTab] = useState<TabId>("scores");
    const [period, setPeriod] = useState<PeriodType>("all");
    const [includeTeams, setIncludeTeams] = useState(false);

    const stats = useMemo(() => {
        const result = new MahjongStats(data.allTeamsAndPlayers, data.teamAndPlayerColors, data.teamIdToPlayerIds);
        [...filterGames(data.matches, period)]
            .sort((a, b) => new Date(a.TIME).getTime() - new Date(b.TIME).getTime())
            .forEach((match, gameIndex) => result.addGame(match, gameIndex));
        result.finish();
        return result;
    }, [data, period]);

    const players = useMemo(() => stats.getDataToShow(includeTeams), [stats, includeTeams]);
    const colors = useMemo(() => assignColors(players), [players]);
    const hasGames = stats.labels.length > 0;

    const message = useMemo(() => {
        const parts: string[] = [];
        const played = players.filter(player => player.numGames > 0);
        const top = (value: (player: typeof players[number]) => number) =>
            [...played].sort((a, b) => value(b) - value(a));
        const [leader, chaser] = top(player => player.scores[player.scores.length - 1]);
        const score = (player: typeof leader) => integerFormat(player.scores[player.scores.length - 1]);
        if (leader) {
            const [average] = top(player => player.averageHand);
            const [biggest] = top(player => player.bestHand);
            parts.push(tC64("scroller.leader", {name: leader.name, score: score(leader)}));
            if (chaser) {
                parts.push(tC64("scroller.chaser", {name: chaser.name, score: score(chaser)}));
            }
            parts.push(tC64("scroller.average", {name: average.name, value: decimalFormat(average.averageHand)}));
            parts.push(tC64("scroller.biggest", {name: biggest.name, hand: integerFormat(biggest.bestHand)}));
        }
        parts.push(tC64("scroller.greetings"));
        return parts.join(" ... ");
    }, [players, tC64]);

    const View = VIEWS[tab];

    return (
        <div className={`${styles.page} ${eightBit.className}`}>
            <Starfield/>
            <div className={styles.rasterBlue}/>
            <div className={styles.logo} aria-hidden><span>{tC64("logo")}</span></div>
            <div className={styles.rasterRed}><h1>{t("title")}</h1></div>
            <div className={styles.screen}>
                <div className={styles.tabs} role="tablist" aria-label={t("title")}>
                    {TABS.map(id => (
                        <button key={id} type="button" role="tab" aria-selected={id === tab} onClick={() => setTab(id)}>
                            {t(`tabs.${id}`)}
                        </button>
                    ))}
                </div>
                <div className={styles.filters}>
                    <Choice
                        value={period}
                        onChange={setPeriod}
                        label={t("period")}
                        options={[
                            {value: "all", label: t("periodAll")},
                            {value: "new", label: t("periodNew")},
                            {value: "year", label: t("periodYear")},
                        ]}
                    />
                    <button type="button" aria-pressed={includeTeams} onClick={() => setIncludeTeams(!includeTeams)}>
                        {tC64(includeTeams ? "teamsOn" : "teamsOff")}
                    </button>
                </div>
                <div role="tabpanel" aria-label={t(`tabs.${tab}`)}>
                    {hasGames ?
                        <View stats={stats} players={players} includeTeams={includeTeams} colors={colors}/> :
                        <p>{tC64("noData")}</p>}
                </div>
            </div>
            <div className={styles.rasterBlue}/>
            <Scroller text={message}/>
            <div className={styles.rasterBlue}/>
        </div>
    );
}
