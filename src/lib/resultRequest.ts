import "server-only";
import {NextRequest, NextResponse} from "next/server";
import {PoolConnection, RowDataPacket} from "mysql2/promise";
import {auth} from "@/auth";
import Connection from "@/lib/connection";
import {MatchForResult, seatedTeamIds, validateResult} from "@/lib/resultValidation";
import {RoundInput} from "@/lib/scoring";

/** Thrown to answer a request to add or correct a round with an error. */
export class ResultRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

interface ResultRequest {
  readonly connection: PoolConnection;
  readonly matchId: string;
  /** The round number as it was sent, not validated. */
  readonly roundNumber: unknown;
  readonly result: RoundInput;
}

async function readBody(req: NextRequest) {
  try {
    return (await req.json()) ?? {};
  } catch {
    throw new ResultRequestError("Invalid JSON", 400);
  }
}

async function requireLogin() {
  if (process.env.REQUIRE_LOGIN) {
    const session = await auth();
    if (!session?.user) {
      throw new ResultRequestError("Unauthorized", 401);
    }
  }
}

async function readResult(connection: PoolConnection, body: any): Promise<RoundInput> {
  const {matchId, scores, eastTeam, winner} = body;
  const [matchRows] = await connection.query<(MatchForResult & RowDataPacket)[]>(
    "SELECT TIME, TEAM_ID_1, TEAM_ID_2, TEAM_ID_3, TEAM_ID_4 FROM Games WHERE GAME_ID = ?",
    [matchId]
  );
  if (!matchRows[0]) {
    throw new ResultRequestError("Match not found", 404);
  }
  const validationError = validateResult(matchRows[0], scores, eastTeam, winner);
  if (validationError) {
    throw new ResultRequestError(validationError, 400);
  }
  // The forms send the scores as text; store them as numbers.
  const numericScores = Object.fromEntries(Object.entries(scores).map(([teamId, hand]) => [teamId, Number(hand)]));
  return {teamIds: seatedTeamIds(matchRows[0]), scores: numericScores, eastTeam, winner};
}

/**
 * Checks the login and the submitted round, and saves it with `save` in a transaction:
 * all four hands are saved together, or none of them.
 */
export async function handleResultRequest<T>(
  req: NextRequest,
  failureMessage: string,
  save: (request: ResultRequest) => Promise<T>
): Promise<NextResponse> {
  let connection: PoolConnection | undefined;
  try {
    const body = await readBody(req);
    await requireLogin();

    connection = await Connection.getInstance().getConnection();
    const result = await readResult(connection, body);

    await connection.beginTransaction();
    const data = await save({connection, matchId: body.matchId, roundNumber: body.round, result});
    await connection.commit();

    return NextResponse.json(data, {status: 200});
  } catch (error) {
    try {
      await connection?.rollback();
    } catch (rollbackError) {
      console.error("Error rolling back result:", rollbackError);
    }
    if (error instanceof ResultRequestError) {
      return NextResponse.json({error: error.message}, {status: error.status});
    }
    console.error(`${failureMessage}:`, error);
    return NextResponse.json({error: failureMessage}, {status: 500});
  } finally {
    connection?.release();
  }
}
