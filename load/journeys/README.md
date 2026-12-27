# Load journeys

Your own load test flows go here, one file per flow, for example `checkout.ts`. Start from a copy of `load/site.ts`:

- keep `export const options = optionsFor();` so the profiles, limits and pass/fail thresholds still apply
- in the default function, do what a real user does (open a page, search, add to cart), with `check()` after each step and `sleep(thinkTime())` between steps
- use `__ENV.BASE_URL` for addresses, and test accounts created for the test, never real customers

Run it: `npm run load -- smoke --script load/journeys/checkout.ts` first, then the bigger profiles.

k6 runs these files itself (not Node.js), so they can only use k6's own modules (`k6`, `k6/http`, ...), not the rest of this project. k6 docs: https://grafana.com/docs/k6/latest/
