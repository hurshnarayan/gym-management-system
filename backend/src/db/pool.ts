import mysql from "mysql2/promise";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { loadEnv } from "../config/env";

export interface QueryResult {
  affectedRows: number;
  insertId: number;
}

export type SqlParam = string | number | boolean | null;

export interface DbClient {
  query<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  execute(sql: string, params?: SqlParam[]): Promise<QueryResult>;
  ping(): Promise<boolean>;
}

let sharedPool: Pool | null = null;

function getPool(): Pool {
  if (!sharedPool) {
    const env = loadEnv();
    sharedPool = mysql.createPool({
      host: env.dbHost,
      port: env.dbPort,
      user: env.dbUser,
      password: env.dbPassword,
      database: env.dbName,
      waitForConnections: true,
      connectionLimit: 10,
      dateStrings: true,
      decimalNumbers: true,
    });
  }
  return sharedPool;
}

/** Creates a DbClient backed by the shared MySQL connection pool. */
export function createMySqlClient(): DbClient {
  return {
    async query<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
      const [rows] = await getPool().query<RowDataPacket[]>(sql, params);
      return rows as unknown as T[];
    },
    async execute(sql: string, params: SqlParam[] = []): Promise<QueryResult> {
      const [result] = await getPool().execute<ResultSetHeader>(sql, params);
      return {
        affectedRows: result.affectedRows,
        insertId: result.insertId,
      };
    },
    async ping(): Promise<boolean> {
      const conn = await getPool().getConnection();
      try {
        await conn.ping();
        return true;
      } finally {
        conn.release();
      }
    },
  };
}
