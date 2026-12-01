import React, {useState} from "react";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableSortLabel from "@mui/material/TableSortLabel";
import {Box, Typography} from "@mui/material";
import {MahjongStats, PlayerData} from "@/lib/statistics";
import {useTranslations} from "next-intl";
import {stickyColumn} from "@/components/statistics/stickyColumn";

interface AverageHandTableProps {
    stats: MahjongStats;
    includeTeams: boolean;
}

type Column = "name" | "averageHand" | "averageWinningHand" | "bestHand" | "rounds";
type SortDirection = "asc" | "desc";

const NUMBER_COLUMNS: Exclude<Column, "name">[] = ["averageHand", "averageWinningHand", "bestHand", "rounds"];

const decimalFormat = new Intl.NumberFormat("sv-SE", {minimumFractionDigits: 1, maximumFractionDigits: 1});
const integerFormat = new Intl.NumberFormat("sv-SE");

const valueOf = (player: PlayerData, column: Exclude<Column, "name">) => {
    switch (column) {
        case "averageHand":
            return player.averageHand;
        case "averageWinningHand":
            return player.averageWinningHand;
        case "bestHand":
            return player.bestHand;
        case "rounds":
            return player.numRounds;
    }
};

const formatValue = (value: number, column: Exclude<Column, "name">) =>
    column === "averageHand" || column === "averageWinningHand" ?
        decimalFormat.format(value) :
        integerFormat.format(value);

const AverageHandTable: React.FC<AverageHandTableProps> = ({
                                                               stats,
                                                               includeTeams
                                                           }) => {
    const t = useTranslations();
    const [sortColumn, setSortColumn] = useState<Column>("averageHand");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
    const [scrolled, setScrolled] = useState(false);

    const players = [...stats.getDataToShow(includeTeams)].sort((a, b) => {
        const result = sortColumn === "name" ?
            a.name.localeCompare(b.name, "sv") :
            valueOf(a, sortColumn) - valueOf(b, sortColumn);
        return sortDirection === "asc" ? result : -result;
    });

    const maxValue = Object.fromEntries(NUMBER_COLUMNS.map(column =>
        [column, Math.max(0, ...players.map(player => valueOf(player, column)))]));

    const handleSort = (column: Column) => {
        if (column === sortColumn) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortColumn(column);
            setSortDirection(column === "name" ? "asc" : "desc");
        }
    };

    const header = (column: Column, label: string, align: "left" | "right" = "right") => (
        <TableCell align={align} sx={column === "name" ? {...stickyColumn(scrolled), zIndex: 3} : {whiteSpace: "nowrap"}}>
            <TableSortLabel
                active={sortColumn === column}
                direction={sortColumn === column ? sortDirection : column === "name" ? "asc" : "desc"}
                onClick={() => handleSort(column)}>
                {label}
            </TableSortLabel>
        </TableCell>
    );

    const columnLabels: { [column in Exclude<Column, "name" | "averageHand">]: string } = {
        averageWinningHand: t("statistics.averageHandColumns.averageWinningHand"),
        bestHand: t("statistics.averageHandColumns.bestHand"),
        rounds: t("statistics.averageHandColumns.rounds"),
    };

    return (
        <Box>
            <TableContainer onScroll={(event) => setScrolled(event.currentTarget.scrollLeft > 0)}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            {header("name", t("common.player"), "left")}
                            {header("averageHand", t("statistics.averageHand"), "left")}
                            {header("averageWinningHand", columnLabels.averageWinningHand)}
                            {header("bestHand", columnLabels.bestHand)}
                            {header("rounds", columnLabels.rounds)}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {players.map((player) => {
                            const isBest = (column: Exclude<Column, "name">) =>
                                valueOf(player, column) > 0 && valueOf(player, column) === maxValue[column];
                            const barWidth = maxValue.averageHand > 0 ?
                                (player.averageHand / maxValue.averageHand) * 100 :
                                0;
                            return (
                                <TableRow key={player.id}>
                                    <TableCell sx={{...stickyColumn(scrolled), color: player.color, fontWeight: "bold"}}>
                                        {player.name}
                                    </TableCell>
                                    <TableCell sx={{minWidth: 140, width: "40%"}}>
                                        <Box sx={{display: "flex", alignItems: "center", gap: 1}}>
                                            <Box sx={{flexGrow: 1, height: 10, borderRadius: 5, bgcolor: "rgba(0, 0, 0, 0.06)"}}>
                                                <Box sx={{
                                                    width: `${barWidth}%`,
                                                    height: "100%",
                                                    borderRadius: 5,
                                                    bgcolor: player.color,
                                                }}/>
                                            </Box>
                                            <Box component="span" sx={{
                                                minWidth: 40,
                                                textAlign: "right",
                                                fontWeight: isBest("averageHand") ? "bold" : undefined,
                                            }}>
                                                {formatValue(player.averageHand, "averageHand")}
                                            </Box>
                                        </Box>
                                    </TableCell>
                                    {(["averageWinningHand", "bestHand", "rounds"] as const).map(column => (
                                        <TableCell key={column} align="right"
                                                   sx={{fontWeight: isBest(column) ? "bold" : undefined}}>
                                            {formatValue(valueOf(player, column), column)}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </TableContainer>
            <Typography variant="body2" sx={{fontStyle: "italic", color: "text.secondary", pt: 2}}>
                {t("statistics.averageHandNote")}
            </Typography>
        </Box>
    );
};

export default AverageHandTable;
