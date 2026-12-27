import type { Env } from '../../config/env';
import type { DbClient, Row } from '../db-client';
import { loadDriver } from '../load-driver';

/** The parts of the "pg" package this adapter uses. */
interface PgPool {
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
  end(): Promise<void>;
}
interface PgDriver {
  Pool: new (options: Record<string, unknown>) => PgPool;
}

/** PostgreSQL (needs: npm install --save-dev pg). Placeholders use "$1, $2": "SELECT * FROM users WHERE email = $1". */
export class PostgresAdapter implements DbClient {
  private constructor(private readonly pool: PgPool) {}

  static async connect(env: Env): Promise<PostgresAdapter> {
    const { Pool } = loadDriver<PgDriver>('postgres');
    const pool = new Pool({
      host: env.DB_HOST,
      port: env.DB_PORT ?? 5432,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      max: 2,
    });
    await pool.query('SELECT 1');
    return new PostgresAdapter(pool);
  }

  async query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    const result = await this.pool.query(sql, params);
    return result.rows as T[];
  }

  async queryOne<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    return (await this.query<T>(sql, params))[0];
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
