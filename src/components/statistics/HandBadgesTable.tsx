import React, {useState} from "react";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableSortLabel from "@mui/material/TableSortLabel";
import {Box, Chip, ToggleButton, ToggleButtonGroup, Typography} from "@mui/material";
import {SxProps, Theme} from "@mui/material/styles";
import {MahjongStats, PlayerData} from "@/lib/statistics";
import {HAND_BADGES, HandBadgeLabelKey} from "@/components/match/HandBadges";
import {useTranslations} from "next-intl";

interface HandBadgesTableProps {
    stats: MahjongStats;
    includeTeams: boolean;
}

/** Column headers for badges whose label depends on the hand. */
const DYNAMIC_LABELS: { [badgeId: string]: HandBadgeLabelKey } = {
    hogmod: "hogmod",
    storvinnare: "storvinnare",
};

const NAME_COLUMN = "name";
const TOTAL_COLUMN = "total";

type ValueMode = "count" | "perGame";
type SortDirection = "asc" | "desc";

const perGameFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 2, maximumFractionDigits: 2});

const totalCount = (counts: { [badgeId: string]: number }) =>
    Object.values(counts).reduce((sum, count) => sum + count, 0);

/** The player column stays visible while the badge columns are scrolled horizontally. */
const stickyColumn = (scrolled: boolean): SxProps<Theme> => ({
    position: "sticky",
    left: 0,
    zIndex: 2,
    backgroundColor: "var(--background-color)",
    whiteSpace: "nowrap",
    // Borders and box shadows are not painted on sticky cells in a collapsed table,
    // so the edge shown while scrolled is drawn with a pseudo-element instead.
    "&::after": {
        content: '""',
        position: "absolute",
        top: 0,
        right: -8,
        bottom: 0,
        width: 8,
        pointerEvents: "none",
        borderLeft: "1px solid rgba(224, 224, 224, 1)",
        background: "linear-gradient(to right, rgba(0, 0, 0, 0.12), transparent)",
        opacity: scrolled ? 1 : 0,
        transition: "opacity 0.2s",
    },
});

const HandBadgesTable: React.FC<HandBadgesTableProps> = ({
                                                             stats,
                                                             includeTeams
                                                         }) => {
    const t = useTranslations();
    const [sortColumn, setSortColumn] = useState<string>(TOTAL_COLUMN);
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
    const [valueMode, setValueMode] = useState<ValueMode>("count");
    const [scrolled, setScrolled] = useState(false);

    const perGame = valueMode === "perGame";

    const valueOf = (player: PlayerData, column: string) => {
        const count = column === TOTAL_COLUMN ?
            totalCount(player.handBadgeCounts) :
            player.handBadgeCounts[column] ?? 0;
        if (!perGame) {
            return count;
        }
        return player.numGames > 0 ? count / player.numGames : 0;
    };

    const formatValue = (value: number) => perGame ? perGameFormat.format(value) : String(value);

    const players = [...stats.getDataToShow(includeTeams)].sort((a, b) => {
        const result = sortColumn === NAME_COLUMN ?
            a.name.localeCompare(b.name, "sv") :
            valueOf(a, sortColumn) - valueOf(b, sortColumn);
        return sortDirection === "asc" ? result : -result;
    });

    // The best value in each column is highlighted.
    const columns = [...HAND_BADGES.map(badge => badge.id), TOTAL_COLUMN];
    const maxValue: { [column: string]: number } = {};
    for (const column of columns) {
        maxValue[column] = Math.max(0, ...players.map(player => valueOf(player, column)));
    }

    const handleSort = (column: string) => {
        if (column === sortColumn) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortColumn(column);
            // Names read best A-Ö, numbers with the highest first.
            setSortDirection(column === NAME_COLUMN ? "asc" : "desc");
        }
    };

    const sortLabel = (column: string, label: React.ReactNode) => (
        <TableSortLabel
            active={sortColumn === column}
            direction={sortColumn === column ? sortDirection : column === NAME_COLUMN ? "asc" : "desc"}
            onClick={() => handleSort(column)}>
            {label}
        </TableSortLabel>
    );

    const valueCell = (player: PlayerData, column: string) => {
        const value = valueOf(player, column);
        const isBest = value > 0 && value === maxValue[column];
        return {
            text: formatValue(value),
            sx: {
                color: value === 0 ? "text.disabled" : undefined,
                fontWeight: isBest ? "bold" : undefined,
            },
        };
    };

    return (
        <Box>
            <ToggleButtonGroup
                value={valueMode}
                exclusive
                size="small"
                sx={{mb: 1}}
                onChange={(_, value: ValueMode | null) => value && setValueMode(value)}>
                <ToggleButton value="count">{t("statistics.badgeValues.count")}</ToggleButton>
                <ToggleButton value="perGame">{t("statistics.badgeValues.perGame")}</ToggleButton>
            </ToggleButtonGroup>
            <TableContainer onScroll={(event) => setScrolled(event.currentTarget.scrollLeft > 0)}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{...stickyColumn(scrolled), zIndex: 3}}>
                                {sortLabel(NAME_COLUMN, t("common.player"))}
                            </TableCell>
                            {HAND_BADGES.map(badge => (
                                <TableCell key={badge.id} align="center" sx={{whiteSpace: "nowrap"}}>
                                    {sortLabel(badge.id, <Chip
                                        label={typeof badge.label === "string"
                                            ? t(`handBadges.${badge.label}`)
                                            : DYNAMIC_LABELS[badge.id] ? t(`handBadges.${DYNAMIC_LABELS[badge.id]}`) : badge.id}
                                        color={badge.color}
                                        size="small"
                                        icon={badge.icon}
                                        sx={{cursor: "pointer"}}
                                    />)}
                                </TableCell>
                            ))}
                            <TableCell align="center">{sortLabel(TOTAL_COLUMN, t("common.total"))}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {players.map(player => {
                            const total = valueCell(player, TOTAL_COLUMN);
                            return (
                                <TableRow key={player.id}>
                                    <TableCell sx={{...stickyColumn(scrolled), color: player.color}}>
                                        {player.name}
                                    </TableCell>
                                    {HAND_BADGES.map(badge => {
                                        const cell = valueCell(player, badge.id);
                                        const longestStreak = player.longestBadgeStreaks[badge.id];
                                        return (
                                            <TableCell key={badge.id} align="center" sx={cell.sx}>
                                                {cell.text}
                                                {longestStreak !== undefined && (
                                                    <Typography variant="caption" color="text.secondary"
                                                                sx={{display: "block", fontWeight: "normal"}}>
                                                        {t("statistics.longestStreak", {streak: longestStreak})}
                                                    </Typography>
                                                )}
                                            </TableCell>
                                        );
                                    })}
                                    <TableCell align="center" sx={{...total.sx, fontWeight: "bold"}}>
                                        {total.text}
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    );
};

export default HandBadgesTable;
