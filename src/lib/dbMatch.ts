import "server-only";

import {queryRows} from "@/lib/db/query";
import {
  Hand,
  IdToColorMap,
  IdToName,
  MatchWithIdx,
  PlayerColor,
  PlayerOrTeam,
  TeamIdToDetails,
  TeamIdToPlayerIds,
  TotalStatistics
} from "@/types/db";

export async function getTotalStatistics(): Promise<TotalStatistics> {
  const rows = await queryRows<TotalStatistics>(`
      SELECT COUNT(DISTINCT Games.GAME_ID)                as totalMatches,
             SUM(IF(IS_WINNER = 1, 1, 0))                 as totalMahjongs,
             COUNT(distinct concat(ROUND, Games.GAME_ID)) as totalRounds
      FROM Hands
             INNER JOIN Games ON Hands.GAME_ID = Games.GAME_ID
    `);
  return rows[0];
}

/** Undefined if there is no such match. Match pages use getMatchOrNotFound instead. */
export async function getMatchById(id: string): Promise<MatchWithIdx | undefined> {
  const rows = await queryRows<MatchWithIdx>(
    "SELECT *, (SELECT COUNT(*) From Games g where g.TIME < Games.TIME AND g.IS_TEST = 0) as GAME_IDX FROM Games WHERE GAME_ID = ? AND IS_TEST = 0",
    [id]
  );
  return rows[0];
}

function toColorMap(rows: readonly (PlayerColor & {readonly id: string})[]): IdToColorMap {
  return Object.fromEntries(
    rows.map(({id, color_red, color_green, color_blue}) => [id, {color_red, color_green, color_blue}])
  );
}

export async function getTeamAndPlayerColors(): Promise<IdToColorMap> {
  return {...await getTeamColors(), ...await getPlayerColors()};
}

/** The color of a team is the average of its players' colors. */
export async function getTeamColors(): Promise<IdToColorMap> {
  return toColorMap(await queryRows(
    `SELECT Teams.TEAM_ID as id, AVG(Players.color_red) as color_red, AVG(Players.color_green) as color_green, AVG(Players.color_blue) as color_blue FROM Teams 
      INNER JOIN Players ON Players.PLAYER_ID = Teams.PLAYER_ID 
      GROUP BY Teams.TEAM_ID`
  ));
}

export async function getPlayerColors(): Promise<IdToColorMap> {
  return toColorMap(await queryRows(
    "SELECT PLAYER_ID as id, color_red, color_green, color_blue FROM Players"
  ));
}

export async function getPlayerEmails(playerId: string): Promise<string[]> {
  const rows = await queryRows<{EMAIL: string}>(
    "SELECT EMAIL FROM PlayerEmails WHERE PLAYER_ID = ? ORDER BY EMAIL",
    [playerId]
  );
  return rows.map((row) => row.EMAIL);
}

export async function getHandsByGameId(id: string): Promise<Hand[]> {
  return queryRows<Hand>("SELECT * FROM Hands WHERE GAME_ID = ? ORDER BY ROUND", [id]);
}

export async function getTeamIdToName(): Promise<IdToName> {
  const rows = await queryRows<{TEAM_ID: string; NAME: string}>(
    `SELECT COALESCE(MAX(TeamAttributes.\`VALUE\`), GROUP_CONCAT(Players.NAME order by Players.NAME separator '+')) as NAME, Teams.TEAM_ID from Teams 
   LEFT OUTER JOIN 
   TeamAttributes 
   ON 
   TeamAttributes.\`TEAM_ID\` = Teams.TEAM_ID 
   INNER JOIN 
   Players 
   ON 
   Players.PLAYER_ID = Teams.PLAYER_ID 
   WHERE 
    TeamAttributes.ATTRIBUTE IS NULL OR TeamAttributes.ATTRIBUTE = 'alias' 
   GROUP BY Teams.TEAM_ID`
  );
  return Object.fromEntries(rows.map((row) => [row.TEAM_ID, row.NAME]));
}

export async function fetchAllTeamsAndPlayers(): Promise<PlayerOrTeam[]> {
  const players = await queryRows<{PLAYER_ID: string; NAME: string}>(
    "SELECT DISTINCT Players.PLAYER_ID, Players.NAME FROM Players"
  );
  const teams = await queryRows<{TEAM_ID: string; NAME: string}>(`
      SELECT 
        Teams.TEAM_ID,
        COALESCE(MAX(TeamAttributes.VALUE), GROUP_CONCAT(Players.NAME ORDER BY Players.NAME SEPARATOR '+')) as NAME
      FROM Teams
      INNER JOIN Players ON Teams.PLAYER_ID = Players.PLAYER_ID
      LEFT OUTER JOIN TeamAttributes ON TeamAttributes.TEAM_ID = Teams.TEAM_ID AND TeamAttributes.ATTRIBUTE = 'alias'
      GROUP BY Teams.TEAM_ID
    `);
  return [
    ...players.map((row) => ({ id: row.PLAYER_ID, name: row.NAME })),
    ...teams.map((row) => ({ id: row.TEAM_ID, name: row.NAME })),
  ];
}

export async function getTeamIdToPlayerIds(): Promise<TeamIdToPlayerIds> {
  const rows = await queryRows<{TEAM_ID: string; PLAYER_ID: string}>(
    "SELECT Teams.TEAM_ID, Players.PLAYER_ID FROM Teams INNER JOIN Players ON Teams.PLAYER_ID = Players.PLAYER_ID"
  );
  const teamIdToPlayerIds: TeamIdToPlayerIds = {};
  for (const row of rows) {
    teamIdToPlayerIds[row.TEAM_ID] ??= [];
    teamIdToPlayerIds[row.TEAM_ID].push(row.PLAYER_ID);
  }
  return teamIdToPlayerIds;
}

interface TeamDetailsRow {
  TEAM_ID: string;
  player_ids: string;
  team_name: string;
  concatenated_name: string;
}

export async function getTeamDetails(): Promise<TeamIdToDetails> {
  const rows = await queryRows<TeamDetailsRow>(`
      SELECT 
        Teams.TEAM_ID,
        GROUP_CONCAT(Players.PLAYER_ID) as player_ids,
        COALESCE(MAX(TeamAttributes.VALUE), GROUP_CONCAT(Players.NAME ORDER BY Players.NAME SEPARATOR '+')) as team_name,
        GROUP_CONCAT(Players.NAME ORDER BY Players.NAME SEPARATOR '+') as concatenated_name
      FROM Teams
      INNER JOIN Players ON Teams.PLAYER_ID = Players.PLAYER_ID
      LEFT OUTER JOIN TeamAttributes ON TeamAttributes.TEAM_ID = Teams.TEAM_ID AND TeamAttributes.ATTRIBUTE = 'alias'
      GROUP BY Teams.TEAM_ID
    `);
  return Object.fromEntries(rows.map((row) => [row.TEAM_ID, {
    id: row.TEAM_ID,
    playerIds: row.player_ids.split(","),
    teamName: row.team_name,
    concatenatedName: row.concatenated_name,
  }]));
}
