import "server-only";
import mysql, { Pool, PoolConnection } from "mysql2/promise";

export default class Connection {
  private static instance: Connection;
  private readonly pool: Pool;

  private constructor() {
    const poolConfig: mysql.PoolOptions = {
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 10,
      // Keep idle connections alive so they aren't silently dropped by the
      // server or a firewall/NAT between the app and the database.
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      timezone: "+01:00",
    };

    this.pool = mysql.createPool(poolConfig);

    // Log errors on pooled connections (e.g. the server closing the connection)
    // instead of letting them disappear silently.
    this.pool.on("connection", (connection) => {
      connection.on("error", (error) => {
        console.error("[db] Connection error:", error);
      });
    });
  }

  public static getInstance(): Connection {
    if (!this.instance) {
      this.instance = new Connection();
    }

    return this.instance;
  }

  /**
   * Returns a connection from the pool. Throws if the database can't be reached,
   * so callers fail loudly (and API routes respond with 500) instead of getting
   * empty results.
   */
  public async getConnection(): Promise<PoolConnection> {
    try {
      return await this.pool.getConnection();
    } catch (error) {
      console.error(
        `[db] Failed to get a database connection (${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}):`,
        error
      );
      throw error;
    }
  }

  public async closePool(): Promise<void> {
    await this.pool.end();
  }
}
