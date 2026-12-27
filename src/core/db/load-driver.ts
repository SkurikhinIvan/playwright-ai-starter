import { createRequire } from 'node:module';
import path from 'node:path';

const requireFromProject = createRequire(path.join(process.cwd(), 'package.json'));

/** The npm package each DB_CLIENT needs. Installed only by people who use that database. */
export const DRIVERS = { mysql: 'mysql2', postgres: 'pg', mssql: 'mssql' } as const;

/**
 * Loads a database driver package, or explains how to install it.
 * Drivers are not installed by default, so most people never download them.
 */
export function loadDriver<T>(client: keyof typeof DRIVERS): T {
  const pkg = DRIVERS[client];
  try {
    return requireFromProject(client === 'mysql' ? 'mysql2/promise' : pkg) as T;
  } catch {
    throw new Error(
      `DB_CLIENT=${client} needs the "${pkg}" package. Install it once with: npm install --save-dev ${pkg}`,
    );
  }
}
