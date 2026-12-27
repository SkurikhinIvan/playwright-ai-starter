/**
 * Optional database layer.
 *
 * Tests never write connection code. They ask the `db` fixture for rows,
 * and the right adapter (MySQL/MariaDB, PostgreSQL or SQL Server) is picked from DB_CLIENT.
 * Each needs its driver package, installed only by people who use that database
 * (npm install --save-dev mysql2 | pg | mssql). npm run doctor says which one is missing.
 *
 * Rule of thumb: tests READ from the database to verify what the UI or API did.
 * Seeding or deleting data belongs in factories and cleanup, not in test bodies.
 */
import type { Env } from '../config/env';

export type Row = Record<string, unknown>;

export interface DbClient {
  /** Runs a query with placeholders and returns all rows. */
  query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  /** Returns the first row, or undefined if there are none. */
  queryOne<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T | undefined>;
  close(): Promise<void>;
}

export async function createDbClient(env: Env): Promise<DbClient> {
  switch (env.DB_CLIENT) {
    case 'mysql': {
      const { MySqlAdapter } = await import('./adapters/mysql.adapter');
      return MySqlAdapter.connect(env);
    }
    case 'postgres': {
      const { PostgresAdapter } = await import('./adapters/postgres.adapter');
      return PostgresAdapter.connect(env);
    }
    case 'mssql': {
      const { MsSqlAdapter } = await import('./adapters/mssql.adapter');
      return MsSqlAdapter.connect(env);
    }
    default:
      throw new Error('Database is not configured. Set DB_CLIENT and the DB_* settings in your env profile.');
  }
}
