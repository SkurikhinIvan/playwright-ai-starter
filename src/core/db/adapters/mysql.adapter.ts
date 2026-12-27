import type { Env } from '../../config/env';
import type { DbClient, Row } from '../db-client';
import { loadDriver } from '../load-driver';

/** The parts of the "mysql2" package this adapter uses. */
interface MySqlPool {
  query(sql: string, params?: unknown[]): Promise<[unknown, unknown]>;
  end(): Promise<void>;
}
interface MySqlDriver {
  createPool(options: Record<string, unknown>): MySqlPool;
}

/** MySQL / MariaDB (needs: npm install --save-dev mysql2). Placeholders use "?": "SELECT * FROM users WHERE email = ?". */
export class MySqlAdapter implements DbClient {
  private constructor(private readonly pool: MySqlPool) {}

  static async connect(env: Env): Promise<MySqlAdapter> {
    const mysql = loadDriver<MySqlDriver>('mysql');
    const pool = mysql.createPool({
      host: env.DB_HOST,
      port: env.DB_PORT ?? 3306,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      connectionLimit: 2,
    });
    await pool.query('SELECT 1');
    return new MySqlAdapter(pool);
  }

  async query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    const [rows] = await this.pool.query(sql, params);
    return rows as T[];
  }

  async queryOne<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    return (await this.query<T>(sql, params))[0];
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
