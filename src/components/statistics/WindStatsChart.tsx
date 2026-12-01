import React, {useState} from "react";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableSortLabel from "@mui/material/TableSortLabel";
import Tooltip from "@mui/material/Tooltip";
import {Box, Typography} from "@mui/material";
import {MahjongStats, PlayerData} from "@/lib/statistics";
import {useTranslations} from "next-intl";
import {stickyColumn} from "@/components/statistics/stickyColumn";

interface WindStatsChartProps {
    stats: MahjongStats;
    readonly includeTeams: boolean;
}

/** In the order the winds are played. */
const WINDS = ["E", "S", "W", "N"] as const;
type Wind = typeof WINDS[number];
type Column = "name" | Wind | "total";
type SortDirection = "asc" | "desc";

/** Difference (in percentage points) from the player's own win rate that gets the strongest colour. */
const FULL_COLOR_DIFFERENCE = 0.05;

const rateFormat = new Intl.NumberFormat("sv-SE", {style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1});
const countFormat = new Intl.NumberFormat("sv-SE");

const winsAndRounds = (data: PlayerData, column: Wind | "total") => {
    if (column === "total") {
        return {
            wins: WINDS.reduce((sum, wind) => sum + data.windWins[wind], 0),
            rounds: WINDS.reduce((sum, wind) => sum + data.windHands[wind], 0),
        };
    }
    return {wins: data.windWins[column], rounds: data.windHands[column]};
};

const rateOf = (data: PlayerData, column: Wind | "total") => {
    const {wins, rounds} = winsAndRounds(data, column);
    return rounds > 0 ? wins / rounds : null;
};

/** Green when the player wins more often than usual in this wind, red when less often. */
const cellBackground = (rate: number | null, playerRate: number | null) => {
    if (rate === null || playerRate === null) {
        return undefined;
    }
    const difference = rate - playerRate;
    const strength = Math.min(Math.abs(difference) / FULL_COLOR_DIFFERENCE, 1) * 0.45;
    return difference >= 0 ? `rgba(46, 160, 67, ${strength})` : `rgba(218, 54, 51, ${strength})`;
};

const WindStatsChart: React.FC<WindStatsChartProps> = ({stats, includeTeams}) => {
    const t = useTranslations();
    const [sortColumn, setSortColumn] = useState<Column>("total");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
    const [scrolled, setScrolled] = useState(false);

    const playerStats = [...stats.getDataToShow(includeTeams)]
        .filter(data => rateOf(data, "total") !== null)
        .sort((a, b) => {
            const result = sortColumn === "name" ?
                a.name.localeCompare(b.name, "sv") :
                (rateOf(a, sortColumn) ?? 0) - (rateOf(b, sortColumn) ?? 0);
            return sortDirection === "asc" ? result : -result;
        });

    const handleSort = (column: Column) => {
        if (column === sortColumn) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortColumn(column);
            setSortDirection(column === "name" ? "asc" : "desc");
        }
    };

    const header = (column: Column, label: string) => (
        <TableCell align={column === "name" ? "left" : "center"}
                   sx={column === "name" ? {...stickyColumn(scrolled), zIndex: 3} : {whiteSpace: "nowrap"}}>
            <TableSortLabel
                active={sortColumn === column}
                direction={sortColumn === column ? sortDirection : column === "name" ? "asc" : "desc"}
                onClick={() => handleSort(column)}>
                {label}
            </TableSortLabel>
        </TableCell>
    );

    const rateCell = (data: PlayerData, column: Wind | "total", bold: boolean, background?: string) => {
        const rate = rateOf(data, column);
        const {wins, rounds} = winsAndRounds(data, column);
        return (
            <TableCell key={column} align="center" sx={{bgcolor: background, fontWeight: bold ? "bold" : undefined}}>
                {rate === null ? "—" : (
                    <Tooltip title={t("statistics.wind.tooltip", {
                        wins: countFormat.format(wins),
                        rounds: countFormat.format(rounds),
                    })}>
                        <span>
                            {rateFormat.format(rate)}
                            <Box component="span" sx={{display: "block", fontSize: "0.8em", color: "text.secondary", fontWeight: "normal"}}>
                                {countFormat.format(wins)}/{countFormat.format(rounds)}
                            </Box>
                        </span>
                    </Tooltip>
                )}
            </TableCell>
        );
    };

    return (
        <Box sx={{pt: 1}}>
            <Box sx={{mb: 2, px: 2, py: 1.5, bgcolor: "#f5f5f5", borderRadius: 2, color: "#555", lineHeight: 1.5}}>
                <strong>{t("statistics.wind.title")}</strong> — {t("statistics.wind.description")}
            </Box>

            {playerStats.length === 0 && (
                <Typography sx={{fontStyle: "italic"}}>{t("statistics.wind.noData")}</Typography>
            )}

            {playerStats.length > 0 && (
                <TableContainer onScroll={(event) => setScrolled(event.currentTarget.scrollLeft > 0)}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                {header("name", t("common.player"))}
                                {WINDS.map(wind => header(wind, t(`common.winds.${wind}`)))}
                                {header("total", t("common.total"))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {playerStats.map(data => {
                                const playerRate = rateOf(data, "total");
                                const windRates = WINDS.map(wind => rateOf(data, wind) ?? -1);
                                const bestRate = Math.max(...windRates);
                                return (
                                    <TableRow key={data.id}>
                                        <TableCell sx={{...stickyColumn(scrolled), color: data.color, fontWeight: "bold"}}>
                                            {data.name}
                                        </TableCell>
                                        {WINDS.map((wind, index) => rateCell(
                                            data,
                                            wind,
                                            windRates[index] === bestRate && bestRate > 0,
                                            cellBackground(rateOf(data, wind), playerRate),
                                        ))}
                                        {rateCell(data, "total", true)}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}

            <Typography variant="body2" sx={{fontStyle: "italic", color: "text.secondary", pt: 2}}>
                {t("statistics.wind.footnote")}
            </Typography>
        </Box>
    );
};

export default WindStatsChart;
