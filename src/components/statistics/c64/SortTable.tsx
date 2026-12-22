import React, {useState} from "react";
import {PlayerData} from "@/lib/statistics";
import {useTranslations} from "next-intl";
import styles from "./c64.module.css";

export interface SortColumn {
    id: string;
    label: string;
    /** null when the player has no value. */
    value: (player: PlayerData) => number | null;
    format: (value: number) => string;
    /** Smaller text below the value. */
    detail?: (player: PlayerData) => string | undefined;
    /** Text colour; without it the best value in the column is white. */
    color?: (player: PlayerData) => string;
}

interface Props {
    readonly players: PlayerData[];
    readonly colors: { [id: string]: string };
    readonly columns: SortColumn[];
    readonly initialSort: string;
}

const NAME = "name";

export default function SortTable({players, colors, columns, initialSort}: Props) {
    const t = useTranslations("common");
    const [sort, setSort] = useState({column: initialSort, descending: true});

    const sortColumn = columns.find(column => column.id === sort.column);
    const sorted = [...players].sort((a, b) => {
        const result = sortColumn ?
            (sortColumn.value(a) ?? -Infinity) - (sortColumn.value(b) ?? -Infinity) || 0 :
            a.name.localeCompare(b.name, "sv");
        return sort.descending ? -result : result;
    });

    const header = (id: string, label: string) => {
        const active = sort.column === id;
        return (
            <th key={id} scope="col" aria-sort={active ? (sort.descending ? "descending" : "ascending") : "none"}>
                <button type="button" onClick={() => setSort({
                    column: id,
                    // Names read best A-Ö, numbers with the highest first.
                    descending: active ? !sort.descending : id !== NAME,
                })}>
                    {label}{active && (sort.descending ? "▼" : "▲")}
                </button>
            </th>
        );
    };

    return (
        <div className={styles.tableWrapper}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        {header(NAME, t("player"))}
                        {columns.map(column => header(column.id, column.label))}
                    </tr>
                </thead>
                <tbody>
                    {sorted.map(player => (
                        <tr key={player.id}>
                            <th scope="row" style={{color: colors[player.id]}}>{player.name}</th>
                            {columns.map(column => {
                                const value = column.value(player);
                                const best = Math.max(...players.map(other => column.value(other) ?? 0));
                                const detail = column.detail?.(player);
                                return (
                                    <td key={column.id}
                                        className={value !== null && value > 0 && value === best ? styles.best : undefined}
                                        style={column.color && {color: column.color(player)}}>
                                        {value === null ? "-" : column.format(value)}
                                        {detail && <small>{detail}</small>}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
