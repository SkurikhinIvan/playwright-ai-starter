/**
 * Environment loading and validation.
 *
 * Settings are read in this order (first one wins):
 *   1. Real environment variables (for example, CI secrets)
 *   2. `.env` in the project root (your local secrets, never committed), used only for the
 *      environment named in its TEST_ENV line
 *   3. `env/<TEST_ENV>.env` (committed, non-secret defaults for each environment)
 *
 * Every value is checked with Zod. If something required is missing or wrong,
 * the run stops right away with a message that says exactly what to fix.
 */
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

const ROOT = path.resolve(__dirname, '../../..');

function loadFile(file: string): void {
  if (fs.existsSync(file)) dotenv.config({ path: file, quiet: true });
}

// 0) Treat empty variables as "not set". CI systems (GitHub Actions) set a missing secret
//    to an empty string, and dotenv never overrides a variable that exists, even an empty one.
//    Without this, an unset secret would hide the value from the env file.
for (const [key, value] of Object.entries(process.env)) {
  if (value === '') delete process.env[key];
}

// 1) Local secrets first (dotenv never overrides variables that already exist).
//    .env belongs to the environment named in its own TEST_ENV line. When a run picks a
//    different environment (for example "npm run demo" while .env says TEST_ENV=dev), its
//    passwords are left out, so your site's login is never sent to the demo, or the other way round.
const envFile = path.join(ROOT, '.env');
const secrets = fs.existsSync(envFile) ? dotenv.parse(fs.readFileSync(envFile)) : {};
const profile = process.env.TEST_ENV ?? secrets.TEST_ENV ?? 'demo';
if (!secrets.TEST_ENV || secrets.TEST_ENV === profile) loadFile(envFile);
// 2) Then the selected environment profile.
const profileFile = path.join(ROOT, 'env', `${profile}.env`);
if (!fs.existsSync(profileFile)) {
  const available = fs
    .readdirSync(path.join(ROOT, 'env'))
    .filter((f) => f.endsWith('.env'))
    .map((f) => f.replace('.env', ''));
  throw new Error(
    `\n✗ Unknown environment "${profile}".\n` +
      `  Expected a file at env/${profile}.env\n` +
      `  Available environments: ${available.join(', ')}\n` +
      `  Fix: set TEST_ENV to one of those, or run "npm run setup" to create a new one.\n`,
  );
}
loadFile(profileFile);

const bool = (fallback: boolean) =>
  z
    .stringbool()
    .optional()
    .transform((v) => v ?? fallback);
const optionalText = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));
const optionalUrl = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined))
  .pipe(z.url({ message: 'must be a full URL like https://api.example.com' }).optional());

function isValidLocale(value: string): boolean {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}

function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const schema = z.object({
  TEST_ENV: z.string().default('demo'),

  // Where the tests point
  BASE_URL: z.url({ message: 'must be a full URL like https://www.example.com' }),
  // Where your app starts, when it lives under a path of the site (e.g. /app for https://example.com/app).
  // Tests and the AI agents open this page first. Page paths in tests stay full paths, like /app/login.
  START_PATH: z.string().regex(/^\//, { message: 'must start with / (for example /app)' }).default('/'),
  API_URL: optionalUrl,
  TEST_DIR: z.string().default('tests'),
  TEST_ID_ATTRIBUTE: z.string().default('data-testid'),

  // Accounts used by tests (keep real passwords in .env or CI secrets, not in env/*.env)
  // Who tests log in as: a throwaway account created for each run ("created"), the fixed account
  // below ("env"), or "auto": created when src/app/accounts.ts can create one. See src/core/auth/accounts.ts.
  TEST_ACCOUNT: z.enum(['auto', 'created', 'env']).default('auto'),
  USER_EMAIL: optionalText,
  USER_PASSWORD: optionalText,
  ADMIN_EMAIL: optionalText,
  ADMIN_PASSWORD: optionalText,

  // Optional: start your app locally before the tests (e.g. "npm run start"), then stop it after.
  WEB_SERVER_COMMAND: optionalText,
  // URL to wait for before tests start. Defaults to BASE_URL.
  WEB_SERVER_URL: optionalUrl,

  // Optional: also run on real installed Microsoft Edge and Google Chrome (npm run test:branded)
  BRANDED_BROWSERS: bool(false),

  // Only for internal environments with self-signed certificates. Never needed for public sites.
  IGNORE_HTTPS_ERRORS: bool(false),

  // Addresses the test browser never loads, comma-separated, e.g. ads that cover buttons or slow pages:
  // BLOCK_URLS=googlesyndication.com,doubleclick.net   See src/core/config/block-urls.ts.
  // Never use it to get around a CAPTCHA or other bot protection.
  BLOCK_URLS: optionalText,

  // Safety: when true, tests tagged @destructive are skipped (use for production)
  READ_ONLY: bool(false),

  // How the browser behaves during tests (all optional):
  // SLOWMO      milliseconds to wait after every browser action, to watch a test or record a demo (e.g. 300)
  // LOCALE      language and number format, e.g. en-US, en-IN, de-DE. Matters for dates, prices and currency
  // TIMEZONE    time zone, e.g. America/New_York, Asia/Kolkata. Matters for dates and "today"
  SLOWMO: z.coerce.number().int().min(0).max(5000).default(0),
  LOCALE: optionalText.refine((v) => !v || isValidLocale(v), { message: 'must be a locale like en-US or de-DE' }),
  TIMEZONE: optionalText.refine((v) => !v || isValidTimeZone(v), {
    message: 'must be a time zone like America/New_York or Europe/Berlin',
  }),

  // Browser log (console errors, JavaScript errors, failed requests) saved as browser-log.txt:
  // on-failure (default), always, or off. See src/core/diagnostics/browser-log.ts.
  BROWSER_LOG: z.enum(['on-failure', 'always', 'off']).default('on-failure'),

  // Reporting
  ALLURE_ENABLED: bool(true),
  // Open reports/allure-report.html in your browser after every local run
  ALLURE_AUTO_OPEN: bool(true),
  FAIL_ON_FLAKY: bool(true),

  // Optional database layer
  // mysql (MySQL, MariaDB), postgres, or mssql (SQL Server, Azure SQL). Each needs its driver package once:
  // npm install --save-dev mysql2 | pg | mssql
  DB_CLIENT: z.enum(['none', 'mysql', 'postgres', 'mssql']).default('none'),
  DB_HOST: optionalText,
  DB_PORT: z.coerce.number().int().positive().optional(),
  DB_USER: optionalText,
  DB_PASSWORD: optionalText,
  DB_NAME: optionalText,
  // SQL Server only: accept a self-signed certificate (common on test servers)
  DB_TRUST_SERVER_CERTIFICATE: bool(false),

  // Optional load tests with k6 (npm run load -- <profile>, see load/lib/profiles.ts).
  // Only "smoke" (1 user, 30 seconds) runs without permission. The bigger profiles need
  // LOAD_TEST_ALLOWED=true: set it only for an environment your team owns and agreed to load test.
  LOAD_TEST_ALLOWED: bool(false),
  LOAD_PATHS: z.string().default('/'),
  LOAD_VUS: z.coerce.number().int().positive().default(10),
  LOAD_MAX_VUS: z.coerce.number().int().positive().default(50),
  LOAD_P95_MS: z.coerce.number().positive().default(800),
  LOAD_MAX_ERROR_RATE: z.coerce.number().min(0).max(1).default(0.01),
  LOAD_SOAK_MINUTES: z.coerce.number().int().positive().default(30),

  // Optional Lighthouse checks
  LIGHTHOUSE_PATHS: z.string().default('/'),
  LH_MIN_PERFORMANCE: z.coerce.number().min(0).max(100).default(50),
  LH_MIN_ACCESSIBILITY: z.coerce.number().min(0).max(100).default(80),
  LH_MIN_BEST_PRACTICES: z.coerce.number().min(0).max(100).default(80),
  LH_MIN_SEO: z.coerce.number().min(0).max(100).default(80),
});

const parsed = schema.safeParse({ ...process.env, TEST_ENV: profile });

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  • ${i.path.join('.') || 'value'}: ${i.message}`).join('\n');
  throw new Error(
    `\n✗ Your settings for the "${profile}" environment have problems:\n${problems}\n\n` +
      `  Fix: edit env/${profile}.env (or .env for secrets), then run "npm run doctor".\n`,
  );
}

export const env = parsed.data;
export type Env = typeof env;

/** True when database settings are complete enough to connect. */
export const dbConfigured = env.DB_CLIENT !== 'none' && !!env.DB_HOST && !!env.DB_USER && !!env.DB_NAME;
