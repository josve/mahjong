import { getHandsByGameId, getTeamIdToName } from "@/lib/dbMatch";
import { getMatchOrNotFound } from "@/lib/matchPage";
import RoundResultFormAdd from "@/components/match/RoundResultFormAdd";
import {IdToName} from "@/types/db";
import { getTranslations } from "next-intl/server";

interface Props {
  readonly matchId: string;
}

export default async function RegisterResultControls({ matchId }: Props) {
  const match = await getMatchOrNotFound(matchId);
  const teamIdToName = await getTeamIdToName();
  const hands = await getHandsByGameId(matchId);
  const nextRound = Math.max(0, ...hands.map((hand) => hand.ROUND)) + 1;
  const t = await getTranslations();
  const relevantTeamIds = [
    match.TEAM_ID_1,
    match.TEAM_ID_2,
    match.TEAM_ID_3,
    match.TEAM_ID_4,
  ];
  const relevantTeams: IdToName = Object.fromEntries(
    Object.entries(teamIdToName).filter(([teamId]) =>
      relevantTeamIds.includes(teamId)
    )
  );

  const matchDate = new Date(match.TIME);
  const isEditable =
    new Date().getTime() - matchDate.getTime() < 24 * 60 * 60 * 1000;

  return (
    <>
      {isEditable ? (
        <>
          <RoundResultFormAdd
            teamIdToName={relevantTeams}
            matchId={matchId}
            round={nextRound}
          />
          <div style={{ marginTop: "20px" }}>
            <a
              href={`/match/${matchId}/correct`}
              style={{
                textDecoration: "underline",
              }}
            >
              {t("match.correctResult")}
            </a>
          </div>
        </>
      ) : (
        <div className="label">
          {t("common.matchTooOld")}
        </div>
      )}
    </>
  );
}
