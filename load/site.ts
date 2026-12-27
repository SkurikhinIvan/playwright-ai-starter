/**
 * The default load test: visits the pages in LOAD_PATHS (env/<name>.env), one after another,
 * like a visitor browsing the site, and checks that every page answers without an error.
 *
 * Run it with npm (never straight with k6: npm adds the safety checks and the report):
 *   npm run load -- smoke      1 user, 30 seconds. Safe on any environment you're allowed to test
 *   npm run load -- load       a normal busy day (needs LOAD_TEST_ALLOWED=true)
 *
 * Want a real user flow (log in, search, add to cart)? Copy this file to load/journeys/<name>.ts,
 * change the default function, and run: npm run load -- load --script load/journeys/<name>.ts
 */
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { optionsFor, thinkTime } from './lib/profiles.ts';

export const options = optionsFor();

const BASE_URL = (__ENV.BASE_URL || '').replace(/\/$/, '');
const PATHS = (__ENV.LOAD_PATHS || '/')
  .split(',')
  .map((p) => p.trim())
  .filter(Boolean);

export default function (): void {
  for (const path of PATHS) {
    group(`Visit ${path}`, () => {
      const response = http.get(`${BASE_URL}${path}`, { tags: { name: path } });
      check(response, {
        'page answers without an error (below 400)': (r) => r.status > 0 && r.status < 400,
        'page is not empty': (r) => typeof r.body === 'string' && r.body.length > 0,
      });
    });
    sleep(thinkTime());
  }
}
