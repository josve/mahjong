import {StatisticsResponse} from "@/types/api";
import {fetchAllTeamsAndPlayers, getTeamAndPlayerColors, getTeamIdToName, getTeamIdToPlayerIds} from "@/lib/dbMatch";
import fetchMatches from "@/lib/fetchMatches";

/** Everything the statistics pages need. */
export default async function fetchStatistics(): Promise<StatisticsResponse> {
    const teamIdToName = await getTeamIdToName();
    const teamIdToPlayerIds = await getTeamIdToPlayerIds();
    const matches = await fetchMatches();
    const allTeamsAndPlayers = await fetchAllTeamsAndPlayers();
    const teamAndPlayerColors = await getTeamAndPlayerColors();

    return {
        allTeamsAndPlayers,
        teamIdToName,
        teamIdToPlayerIds,
        teamAndPlayerColors,
        matches
    };
}
