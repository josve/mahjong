import "server-only";
import {QueryResult, ResultSetHeader, RowDataPacket} from "mysql2/promise";
import Connection from "@/lib/connection";

async function run<T extends QueryResult>(sql: string, params: unknown[]): Promise<T> {
    const connection = await Connection.getInstance().getConnection();
    try {
        const [result] = await connection.query<T>(sql, params);
        return result;
    } finally {
        connection.release();
    }
}

/** Runs a SELECT. The row type is not checked against the database, so it has to match the columns. */
export function queryRows<Row>(sql: string, params: unknown[] = []): Promise<Row[]> {
    return run<(Row & RowDataPacket)[]>(sql, params);
}

/** Runs an INSERT, UPDATE or DELETE. For several that belong together, use a transaction instead. */
export function execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
    return run<ResultSetHeader>(sql, params);
}
