import type { Env } from '../../config/env';
import type { DbClient, Row } from '../db-client';
import { loadDriver } from '../load-driver';

/** The parts of the "mssql" package this adapter uses. */
interface MsSqlRequest {
  input(name: string, value: unknown): MsSqlRequest;
  query(sql: string): Promise<{ recordset: unknown[] }>;
}
interface MsSqlPool {
  connect(): Promise<MsSqlPool>;
  request(): MsSqlRequest;
  close(): Promise<void>;
}
interface MsSqlDriver {
  ConnectionPool: new (config: Record<string, unknown>) => MsSqlPool;
}

/**
 * Microsoft SQL Server and Azure SQL (needs: npm install --save-dev mssql).
 * Placeholders use "@p1, @p2" in the order of the params: "SELECT * FROM users WHERE email = @p1".
 * DB_TRUST_SERVER_CERTIFICATE=true for test servers with a self-signed certificate.
 */
export class MsSqlAdapter implements DbClient {
  private constructor(private readonly pool: MsSqlPool) {}

  static async connect(env: Env): Promise<MsSqlAdapter> {
    const { ConnectionPool } = loadDriver<MsSqlDriver>('mssql');
    const pool = await new ConnectionPool({
      server: env.DB_HOST,
      port: env.DB_PORT ?? 1433,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      pool: { max: 2 },
      options: { encrypt: true, trustServerCertificate: env.DB_TRUST_SERVER_CERTIFICATE },
    }).connect();
    await pool.request().query('SELECT 1');
    return new MsSqlAdapter(pool);
  }

  async query<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    const request = this.pool.request();
    params.forEach((value, index) => request.input(`p${index + 1}`, value));
    const result = await request.query(sql);
    return result.recordset as T[];
  }

  async queryOne<T extends Row = Row>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    return (await this.query<T>(sql, params))[0];
  }

  async close(): Promise<void> {
    await this.pool.close();
  }
}
