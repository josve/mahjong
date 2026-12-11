import "server-only";
import fs from "node:fs";
import mysql, { Pool, PoolConnection } from "mysql2/promise";

const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "::1"];

/**
 * MySQL 8 authenticates with caching_sha2_password, which needs the server's
 * RSA public key whenever the password isn't in the server's cache (e.g. after
 * a MySQL restart). mysql2 doesn't fetch that key over a non-TLS connection by
 * default since it could be swapped on the way. Over loopback there is no
 * network path, so it's allowed there; elsewhere use TLS, a socket, a pinned
 * key or opt in explicitly.
 */
function authOptions(): mysql.PoolOptions {
  const options: mysql.PoolOptions = {};

  if (process.env.DB_SOCKET_PATH) {
    options.socketPath = process.env.DB_SOCKET_PATH;
  }
  if (process.env.DB_SERVER_PUBLIC_KEY_PATH) {
    options.serverPublicKey = fs.readFileSync(process.env.DB_SERVER_PUBLIC_KEY_PATH, "utf8");
  }
  if (process.env.DB_SSL === "true") {
    options.ssl = {};
  }

  const allowEnv = process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL;
  options.allowPublicKeyRetrieval = allowEnv !== undefined
    ? allowEnv === "true"
    : LOOPBACK_HOSTS.includes(process.env.DB_HOST ?? "localhost");

  return options;
}

export default class Connection {
  private static instance: Connection;
  private readonly pool: Pool;

  private constructor() {
    const poolConfig: mysql.PoolOptions = {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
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
      ...authOptions(),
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
        `[db] Failed to get a database connection (${process.env.DB_SOCKET_PATH ?? `${process.env.DB_HOST}:${process.env.DB_PORT ?? 3306}`}/${process.env.DB_NAME}):`,
        error
      );
      throw error;
    }
  }

  public async closePool(): Promise<void> {
    await this.pool.end();
  }
}
