/**
 * Load profiles: how many virtual users (VUs), for how long, and what "good enough" means.
 * `npm run load -- <profile>` passes the settings below in as environment variables.
 *
 *   smoke   1 user for 30 seconds: does the script work, and is the site fine with a little traffic?
 *   load    normal busy day: ramp up to LOAD_VUS users, stay there, ramp down (about 5 minutes)
 *   stress  more than normal: up to 2 × LOAD_VUS, to see where it starts to slow down
 *   spike   a sudden rush: jump to 3 × LOAD_VUS for a minute, then back down
 *   soak    normal traffic for a long time (LOAD_SOAK_MINUTES), to catch slow leaks
 *
 * Every number is capped at LOAD_MAX_VUS, so a typo can't turn into a flood.
 */
import type { Options } from 'k6/options';

const num = (name: string, fallback: number): number => {
  const value = Number(__ENV[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export const PROFILE = (__ENV.LOAD_PROFILE || 'smoke').toLowerCase();
const VUS = num('LOAD_VUS', 10);
const MAX_VUS = num('LOAD_MAX_VUS', 50);
const SOAK_MINUTES = num('LOAD_SOAK_MINUTES', 30);
const P95_MS = num('LOAD_P95_MS', 800);
const MAX_ERROR_RATE = num('LOAD_MAX_ERROR_RATE', 0.01);

const cap = (vus: number): number => Math.min(Math.max(1, Math.round(vus)), MAX_VUS);

const stagesByProfile: Record<string, Options['stages']> = {
  load: [
    { duration: '1m', target: cap(VUS) },
    { duration: '3m', target: cap(VUS) },
    { duration: '1m', target: 0 },
  ],
  stress: [
    { duration: '1m', target: cap(VUS) },
    { duration: '2m', target: cap(VUS * 1.5) },
    { duration: '2m', target: cap(VUS * 2) },
    { duration: '1m', target: 0 },
  ],
  spike: [
    { duration: '30s', target: cap(VUS) },
    { duration: '15s', target: cap(VUS * 3) },
    { duration: '1m', target: cap(VUS * 3) },
    { duration: '15s', target: cap(VUS) },
    { duration: '30s', target: 0 },
  ],
  soak: [
    { duration: '2m', target: cap(VUS) },
    { duration: `${SOAK_MINUTES}m`, target: cap(VUS) },
    { duration: '2m', target: 0 },
  ],
};

/** k6 options for the chosen profile, with pass/fail thresholds. */
export function optionsFor(profile = PROFILE): Options {
  const shape: Options =
    profile === 'smoke' ? { vus: 1, duration: '30s' } : { stages: stagesByProfile[profile] ?? stagesByProfile.load };
  return {
    ...shape,
    tags: { profile },
    thresholds: {
      // Stop early when more than the allowed share of requests fail: no point hammering a broken site.
      http_req_failed: [{ threshold: `rate<${MAX_ERROR_RATE}`, abortOnFail: true, delayAbortEval: '15s' }],
      // 95 out of 100 requests must answer faster than LOAD_P95_MS.
      http_req_duration: [`p(95)<${P95_MS}`],
      // Every check (status codes, page content) must pass at least 99% of the time.
      checks: ['rate>0.99'],
    },
    summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
  };
}

/** A random pause of 1 to 3 seconds between pages, like a real person reading. */
export function thinkTime(): number {
  return 1 + Math.random() * 2;
}
