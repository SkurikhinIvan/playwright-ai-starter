/**
 * npm run load -- smoke                 1 user for 30 seconds: checks the load test works (always allowed)
 * npm run load -- load                  a normal busy day: up to LOAD_VUS users for about 5 minutes
 * npm run load -- stress | spike | soak see load/lib/profiles.ts
 * npm run load -- load --script load/journeys/checkout.ts   your own flow instead of load/site.ts
 *
 * Runs a k6 load test against BASE_URL with the safety checks below, then explains the result
 * in plain words and saves an HTML report in reports/load/.
 *
 * Safety (load tests can slow down or break a site for everyone using it):
 *   - only "smoke" runs without permission; the others need LOAD_TEST_ALLOWED=true in env/<name>.env
 *   - never anything bigger than smoke on a read-only (production) environment
 *   - AI agents may only run smoke; bigger load tests are started by a person
 *   - LOAD_MAX_VUS caps the number of users, and a test stops by itself when too many requests fail
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../src/core/config/env';

const PROFILES = ['smoke', 'load', 'stress', 'spike', 'soak'] as const;
type Profile = (typeof PROFILES)[number];
const DESCRIPTIONS: Record<Profile, string> = {
  smoke: '1 user for 30 seconds',
  load: `up to ${Math.min(env.LOAD_VUS, env.LOAD_MAX_VUS)} users for about 5 minutes`,
  stress: `up to ${Math.min(env.LOAD_VUS * 2, env.LOAD_MAX_VUS)} users for about 6 minutes`,
  spike: `a jump to ${Math.min(env.LOAD_VUS * 3, env.LOAD_MAX_VUS)} users for a minute (about 3 minutes in total)`,
  soak: `${Math.min(env.LOAD_VUS, env.LOAD_MAX_VUS)} users for about ${env.LOAD_SOAK_MINUTES + 4} minutes`,
};

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

const args = process.argv.slice(2);
const profile = (args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--script') ??
  'smoke') as Profile;
const script = args.includes('--script') ? args[args.indexOf('--script') + 1] : 'load/site.ts';

if (!PROFILES.includes(profile)) fail(`Unknown profile "${profile}". Use one of: ${PROFILES.join(', ')}.`);
if (!script || !fs.existsSync(script)) fail(`Load test file not found: ${script}`);

// ---------------------------------------------------------------- safety checks
const customScript = script !== 'load/site.ts';
if (profile !== 'smoke' || (customScript && env.READ_ONLY)) {
  if (process.env.CLAUDECODE || process.env.AI_AGENT) {
    fail('AI agents may only run "npm run load -- smoke". Bigger load tests are started by a person.');
  }
  if (env.READ_ONLY) {
    fail(`"${env.TEST_ENV}" is read-only (READ_ONLY=true), usually production. Only the smoke profile runs here.`);
  }
  if (!env.LOAD_TEST_ALLOWED) {
    fail(
      `The "${profile}" profile needs permission for this environment.\n` +
        '  Load tests can slow down or break a site for everyone using it. If your team owns\n' +
        `  ${env.BASE_URL} and agreed to load test it, add LOAD_TEST_ALLOWED=true to env/${env.TEST_ENV}.env.\n` +
        "  Never load test a website you don't own (public demo sites included).",
    );
  }
}

// ---------------------------------------------------------------- find k6
const localK6 = path.join('tools', 'k6', process.platform === 'win32' ? 'k6.exe' : 'k6');
const k6 = fs.existsSync(localK6) ? localK6 : 'k6';
if (spawnSync(k6, ['version'], { stdio: 'ignore' }).error) {
  fail('k6 (the load testing tool) is not installed yet. Install it with: npm run load:install');
}

// ---------------------------------------------------------------- run
const outDir = path.join('reports', 'load');
fs.mkdirSync(outDir, { recursive: true });
const summaryFile = path.join(outDir, `${profile}-summary.json`);
const reportFile = path.join(outDir, `${profile}-report.html`);
fs.rmSync(summaryFile, { force: true });

console.log(`\n▶ Load test "${profile}": ${DESCRIPTIONS[profile]}`);
console.log(`  Site: ${env.BASE_URL} (environment "${env.TEST_ENV}")`);
console.log(`  Pages: ${customScript ? script : env.LOAD_PATHS}`);
console.log(
  `  Pass if: 95% of requests answer within ${env.LOAD_P95_MS} ms and fewer than ${env.LOAD_MAX_ERROR_RATE * 100}% fail`,
);
console.log('  Stop it any time with Ctrl+C.\n');

const run = spawnSync(k6, ['run', '--summary-export', summaryFile, script], {
  stdio: 'inherit',
  env: {
    ...process.env,
    BASE_URL: env.BASE_URL,
    LOAD_PROFILE: profile,
    LOAD_PATHS: env.LOAD_PATHS,
    LOAD_VUS: String(env.LOAD_VUS),
    LOAD_MAX_VUS: String(env.LOAD_MAX_VUS),
    LOAD_P95_MS: String(env.LOAD_P95_MS),
    LOAD_MAX_ERROR_RATE: String(env.LOAD_MAX_ERROR_RATE),
    LOAD_SOAK_MINUTES: String(env.LOAD_SOAK_MINUTES),
    // k6's built-in HTML report, saved when the test ends (no web server, nothing opens).
    K6_WEB_DASHBOARD: 'true',
    K6_WEB_DASHBOARD_PORT: '-1',
    K6_WEB_DASHBOARD_EXPORT: reportFile,
  },
});

// ---------------------------------------------------------------- explain the result
interface Summary {
  metrics: Record<
    string,
    { [stat: string]: number | Record<string, boolean> | undefined; thresholds?: Record<string, boolean> }
  >;
}
if (fs.existsSync(summaryFile)) {
  const summary = JSON.parse(fs.readFileSync(summaryFile, 'utf8')) as Summary;
  const m = summary.metrics;
  const stat = (metric: string, key: string): number | undefined => m[metric]?.[key] as number | undefined;
  const p95 = stat('http_req_duration', 'p(95)');
  const failedRate = stat('http_req_failed', 'value');
  const requests = stat('http_reqs', 'count');
  const perSecond = stat('http_reqs', 'rate');
  const broken = Object.entries(m).flatMap(([name, metric]) =>
    Object.entries(metric.thresholds ?? {})
      // In the summary file, true means the threshold was crossed (failed).
      .filter(([, crossed]) => crossed)
      .map(([rule]) => `${name}: ${rule}`),
  );
  console.log('\nResult in plain words');
  console.log(`  Requests: ${requests ?? '?'} (${perSecond?.toFixed(1) ?? '?'} per second)`);
  console.log(
    `  95% of requests answered within: ${p95 !== undefined ? `${Math.round(p95)} ms` : '?'} (limit ${env.LOAD_P95_MS} ms)`,
  );
  console.log(
    `  Failed requests: ${failedRate !== undefined ? `${(failedRate * 100).toFixed(2)}%` : '?'} (limit ${env.LOAD_MAX_ERROR_RATE * 100}%)`,
  );
  if (broken.length) for (const rule of broken) console.log(`  ✗ Missed: ${rule}`);
  console.log(broken.length || run.status ? '  ✗ The site did not meet the limits.' : '  ✓ The site met every limit.');
  console.log(`  Full report: ${reportFile} (open it in a browser)\n`);
}
process.exit(run.status ?? 1);
