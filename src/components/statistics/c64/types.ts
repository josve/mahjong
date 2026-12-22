import {MahjongStats, PlayerData} from "@/lib/statistics";

export interface ViewProps {
    readonly stats: MahjongStats;
    /** The players (and teams) to show. */
    readonly players: PlayerData[];
    readonly includeTeams: boolean;
    /** The C64 colour of each player. */
    readonly colors: { [id: string]: string };
}
