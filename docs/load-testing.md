# Load testing with k6

Functional tests check that the site **works**. Load tests check that it **keeps working when many people use it at once**. This framework uses [Grafana k6](https://grafana.com/docs/k6/latest/), a free, widely used load testing tool.

> **Only load test environments your team owns.** A load test sends many requests on purpose and can slow down or break a site for everyone using it. Never point it at a public demo site or a site you don't own. The framework enforces this: see "Safety" below.

## Set up (once)

```bash
npm run load:install     # downloads k6 into tools/k6/ (no admin rights, checksum-verified)
```

Already have k6 (`brew install k6`, `winget install k6`)? Then you can skip this: `npm run load` uses the k6 on your PATH too. The setup script can also do it: `./setup.sh --with-k6`.

## Run

```bash
npm run load -- smoke            # 1 user for 30 seconds: does it work? Allowed everywhere
npm run load -- load             # a normal busy day: up to LOAD_VUS users for about 5 minutes
npm run load -- stress           # up to 2 × LOAD_VUS, to see where it starts to slow down
npm run load -- spike            # a sudden rush: 3 × LOAD_VUS for a minute
npm run load -- soak             # normal load for LOAD_SOAK_MINUTES (default 30), to find slow leaks
```

Start with `smoke`. When it passes, move up one profile at a time.

After each run you get a short verdict in plain words, and a full HTML report with charts in `reports/load/<profile>-report.html`.

## What it visits

By default `load/site.ts` opens the pages in `LOAD_PATHS` one after another, like a visitor browsing, with a 1–3 second pause between pages. It checks that every page answers without an error.

For a real user flow (log in, search, add to cart), copy `load/site.ts` to `load/journeys/<name>.ts` and change the default function. Then:

```bash
npm run load -- smoke --script load/journeys/checkout.ts
```

k6 runs these files itself, not Node.js, so they can only use k6's modules (`k6`, `k6/http`, ...). See `load/journeys/README.md`.

## Settings

In `env/<name>.env`:

| Setting | Default | Meaning |
|---|---|---|
| `LOAD_PATHS` | `/` | Pages to visit, comma-separated: `/,/products,/about` |
| `LOAD_VUS` | `10` | Virtual users at normal load |
| `LOAD_MAX_VUS` | `50` | Hard cap for every profile, so a typo can't become a flood |
| `LOAD_P95_MS` | `800` | Pass only if 95% of requests answer within this many milliseconds |
| `LOAD_MAX_ERROR_RATE` | `0.01` | Pass only if fewer than this share of requests fail (0.01 = 1%) |
| `LOAD_SOAK_MINUTES` | `30` | How long the soak profile holds |
| `LOAD_TEST_ALLOWED` | `false` | Must be `true` for anything bigger than smoke |

## Safety

- **Smoke always runs.** It is one user, about one request every two seconds: lighter than a real visitor.
- **Everything bigger needs permission:** `LOAD_TEST_ALLOWED=true` in that environment's file. Set it only when your team owns the environment and agreed to load test it (and ideally told the people who run it).
- **Never on read-only environments** (`READ_ONLY=true`, usually production): only smoke runs there.
- **AI agents may only run smoke.** The bigger profiles refuse to start from Claude Code and similar tools: a person starts them.
- **It stops by itself** when more than `LOAD_MAX_ERROR_RATE` of requests fail, so a struggling site isn't pushed further.

## Reading the result

- **95% of requests answered within X ms**: the main speed number. Averages hide slow requests; this doesn't.
- **Failed requests**: errors and timeouts. Anything above zero is worth a look.
- **Requests per second**: how much traffic the test produced.

In the HTML report, watch whether response times climb as users are added (stress), or slowly over time (soak).

## In CI

Run `smoke` in CI against a test environment you own, for example after deployment:

```yaml
- run: npm run load:install
- run: npm run load -- smoke
```

Keep bigger profiles for planned runs, not every pull request.
