/**
 * npm run plan:check -- <page> [--run] [--update-index]
 *
 * Compares a page's test plan (specs/<page>.plan.md) with its tests (tests/<page>/), without any AI:
 *   - the plan is well formed: Status line, numbering, one priority tag and a File per scenario
 *   - every scenario has a test, and every test belongs to a scenario
 *   - how many tests are marked as possible bugs (test.fail) or switched off (fixme)
 *
 *   --run            also runs the page's tests on desktop-chrome and mobile-chrome
 *   --repeat <n>     with --run: runs every test n times (at most 10, one at a time), to catch flaky tests.
 *                    Green needs every repeat to pass
 *   --update-index   writes the computed Status, Tests and a short summary into knowledge/pages/index.md
 *
 * Tests are linked to scenarios by an annotation the test-generator adds:
 *   test('title @regression', { annotation: { type: 'scenario', description: '2.3' } }, async (...) => { ... })
 * Tests without it are matched by title, with a note to add the annotation.
 *
 * The page's Status comes from this script, so it is counted, not guessed:
 *   todo → explored (profile exists) → planned (plan is a draft) → approved → generated (tests exist)
 *   → green (every scenario has a test, and with --run every test passed). "blocked" is only set by people.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const page = args.find((a) => !a.startsWith('--'));
const RUN = args.includes('--run');
const UPDATE_INDEX = args.includes('--update-index');
const PROJECTS = ['desktop-chrome', 'mobile-chrome'];
// --repeat: capped at 10 and run one test at a time, so we never hammer a shared site (knowledge/guardrails.md).
const repeatArg = Number(args[args.indexOf('--repeat') + 1]);
const REPEAT = args.includes('--repeat') && repeatArg > 1 ? Math.min(Math.floor(repeatArg), 10) : 1;

if (!page) {
  console.error(
    'Usage: npm run plan:check -- <page> [--run] [--update-index]   (for example: npm run plan:check -- login)',
  );
  process.exit(1);
}

const rel = (...parts: string[]): string => path.join(ROOT, ...parts);
const problems: string[] = [];
const notes: string[] = [];

// ---------------------------------------------------------------- 1. The plan

interface Scenario {
  id: string;
  title: string;
  tags: string[];
  file?: string;
}

const planFile = `specs/${page}.plan.md`;
const plan = fs.existsSync(rel(planFile)) ? fs.readFileSync(rel(planFile), 'utf8') : undefined;
const planStatus = plan?.match(/^\s*\**Status:\s*(\w+)/im)?.[1]?.toLowerCase();
const scenarios: Scenario[] = [];

if (plan) {
  if (!planStatus) problems.push(`${planFile} has no "Status: draft" or "Status: approved" line`);
  let suite = 0;
  let expectedScenario = 0;
  for (const line of plan.split('\n')) {
    // Scenarios end where the notes start ("## Coverage notes", "## Questions", "## Possible bugs").
    if (/^##\s+(Coverage notes|Questions|Possible bugs|Observations|Changes after review)/i.test(line)) break;
    const suiteMatch = line.match(/^###\s+(\d+)\.\s+(.+)/);
    if (suiteMatch) {
      suite += 1;
      expectedScenario = 0;
      if (Number(suiteMatch[1]) !== suite) problems.push(`Suite "${suiteMatch[0].trim()}" should be number ${suite}`);
      continue;
    }
    const scenarioMatch = line.match(/^####\s+(\d+)\.(\d+)\.?\s+(.+)/);
    if (scenarioMatch) {
      expectedScenario += 1;
      const id = `${scenarioMatch[1]}.${scenarioMatch[2]}`;
      if (id !== `${suite}.${expectedScenario}`)
        problems.push(`Scenario ${id} should be numbered ${suite}.${expectedScenario}`);
      const tags = scenarioMatch[3].match(/@[\w-]+/g) ?? [];
      const title = scenarioMatch[3].replace(/@[\w-]+/g, '').trim();
      const priority = tags.filter((t) => t === '@smoke' || t === '@regression');
      if (priority.length !== 1) problems.push(`Scenario ${id} needs exactly one of @smoke or @regression`);
      scenarios.push({ id, title, tags });
      continue;
    }
    const fileMatch = line.match(/^\*\*File:\*\*\s*`([^`]+)`/);
    if (fileMatch && scenarios.length) scenarios[scenarios.length - 1].file = fileMatch[1];
  }
  for (const s of scenarios) if (!s.file) problems.push(`Scenario ${s.id} has no **File:** line`);

  // "Scenario 3.3" mentioned in Questions or Possible bugs must exist.
  const ids = new Set(scenarios.map((s) => s.id));
  for (const [, id] of plan.matchAll(/[Ss]cenario\s+(\d+\.\d+)/g)) {
    if (!ids.has(id)) problems.push(`The plan mentions scenario ${id}, but there is no such scenario`);
  }
}

// ---------------------------------------------------------------- 2. The tests

interface FoundTest {
  title: string;
  file: string;
  line: number;
  scenario?: string;
  possibleBug: boolean;
  statuses: string[]; // one per project, after --run
}

interface JsonSpec {
  title: string;
  file: string;
  line: number;
  tests: { annotations: { type: string; description?: string }[]; status?: string }[];
}
interface JsonSuite {
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}

const testDir = `tests/${page}/`;
function playwright(extra: string[]): JsonSuite[] {
  const out = path.join(os.tmpdir(), `plan-check-${process.pid}.json`);
  const cli = rel('node_modules', '@playwright', 'test', 'cli.js');
  const result = spawnSync(
    process.execPath,
    [cli, 'test', testDir, ...PROJECTS.map((p) => `--project=${p}`), ...extra],
    {
      cwd: ROOT,
      stdio: RUN ? ['ignore', 'inherit', 'inherit'] : ['ignore', 'ignore', 'pipe'],
      env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: out, PLAYWRIGHT_JSON_OUTPUT_NAME: out },
    },
  );
  if (!fs.existsSync(out)) {
    console.error(`✗ Could not list the tests in ${testDir}.\n${result.stderr?.toString() ?? ''}`);
    process.exit(1);
  }
  const report = JSON.parse(fs.readFileSync(out, 'utf8')) as {
    suites: JsonSuite[];
    errors?: { message?: string }[];
  };
  fs.rmSync(out, { force: true });
  // A file that doesn't load (syntax error, bad import) would look like "no tests". Say so instead.
  if (!RUN && report.errors?.length) {
    console.error(`✗ Some test files in ${testDir} don't load, so the tests can't be counted. Fix these first:`);
    for (const e of report.errors) console.error(`  ${(e.message ?? '').split('\n').slice(0, 3).join('\n  ')}`);
    process.exit(1);
  }
  return report.suites;
}

const tests = new Map<string, FoundTest>(); // one entry per test, across projects
const setupStatuses: string[] = []; // results of "log in once" (tests/auth.setup.ts) in this run
if (fs.existsSync(rel(testDir))) {
  const walk = (suites: JsonSuite[]): void => {
    for (const s of suites) {
      for (const spec of s.specs ?? []) {
        // Only this page's tests (not the "log in once" setup test, which Playwright lists too).
        const file = path.posix.join('tests', spec.file.split(path.sep).join('/'));
        if (/\.setup\.ts$/.test(file)) {
          for (const t of spec.tests) if (t.status) setupStatuses.push(t.status);
          continue;
        }
        if (!file.startsWith(testDir)) continue;
        const key = `${file}:${spec.line}:${spec.title}`;
        const found = tests.get(key) ?? { title: spec.title, file, line: spec.line, possibleBug: false, statuses: [] };
        for (const t of spec.tests) {
          const scenario = t.annotations.find((a) => a.type === 'scenario')?.description;
          if (scenario) found.scenario = scenario;
          if (t.annotations.some((a) => a.type === 'possible bug')) found.possibleBug = true;
          if (t.status) found.statuses.push(t.status);
        }
        tests.set(key, found);
      }
      walk(s.suites ?? []);
    }
  };
  const runArgs = ['--reporter=list,json', ...(REPEAT > 1 ? [`--repeat-each=${REPEAT}`, '--workers=1'] : [])];
  walk(playwright(RUN ? runArgs : ['--list', '--reporter=json']));
}

// Page checks (written by page-explorer) belong to no scenario.
const isPageCheck = (t: FoundTest): boolean => t.file.endsWith('.page-check.spec.ts');
const normalize = (title: string): string =>
  title
    .replace(/@[\w-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// Link tests to scenarios: annotation first, then title.
const covered = new Map<string, FoundTest[]>();
const orphans: FoundTest[] = [];
let matchedByTitle = 0;
for (const t of tests.values()) {
  if (isPageCheck(t)) continue;
  let id = t.scenario;
  if (!id) {
    const title = normalize(t.title);
    id = scenarios.find((s) => title === normalize(s.title) || title.startsWith(`${normalize(s.title)}:`))?.id;
    if (id) matchedByTitle += 1;
  }
  if (id && scenarios.some((s) => s.id === id)) covered.set(id, [...(covered.get(id) ?? []), t]);
  else orphans.push(t);
}
const missing = scenarios.filter((s) => !covered.has(s.id));
const possibleBugs = [...tests.values()].filter((t) => t.possibleBug).length;

// fixme = switched off. Only visible in the source, because it is called inside the test.
const fixmeCount = fs.existsSync(rel(testDir))
  ? fs
      .readdirSync(rel(testDir))
      .filter((f) => f.endsWith('.ts'))
      .reduce((n, f) => n + (fs.readFileSync(rel(testDir, f), 'utf8').match(/test\.fixme\(/g)?.length ?? 0), 0)
  : 0;

// ---------------------------------------------------------------- 3. Results of --run

let runOk: boolean | undefined;
// "Log in once" was skipped (no account): logged-in behavior was not really checked.
const setupSkipped = RUN && setupStatuses.includes('skipped');
const setupFailed = RUN && setupStatuses.some((s) => s === 'unexpected');
const notRun: string[] = [];
if (RUN) {
  const all = [...tests.values()].flatMap((t) => t.statuses);
  runOk = all.length > 0 && !all.some((s) => s === 'unexpected' || s === 'flaky');
  for (const [id, list] of covered) {
    if (!list.some((t) => t.statuses.includes('expected'))) notRun.push(id);
  }
}

// ---------------------------------------------------------------- 4. Status

const hasProfile = fs.existsSync(rel('knowledge', 'pages', `${page}.md`));
let status: string;
if (!plan) status = hasProfile ? 'explored' : 'todo';
else if (planStatus !== 'approved') status = 'planned';
else if (covered.size === 0) status = 'approved';
else if (missing.length || orphans.length || problems.length) status = 'generated';
else if (RUN) status = runOk && notRun.length === 0 ? 'green' : 'generated';
else status = 'generated'; // green needs a run

// ---------------------------------------------------------------- 5. Report

console.log(`\nplan:check ${page}`);
if (!plan) console.log(`  · No plan yet (${planFile}).`);
else console.log(`  · Plan: ${scenarios.length} scenarios, Status: ${planStatus ?? 'missing'}`);
console.log(`  · Tests: ${[...tests.values()].filter((t) => !isPageCheck(t)).length} in ${testDir} (+ page check)`);
console.log(`  · Covered: ${covered.size} of ${scenarios.length} scenarios`);
for (const s of missing) console.log(`  ✗ No test for scenario ${s.id}: ${s.title}`);
for (const t of orphans) console.log(`  ✗ Test without a scenario: "${t.title}" (${t.file}:${t.line})`);
if (matchedByTitle) {
  notes.push(`${matchedByTitle} test(s) matched by title only`);
  console.log(
    `  ! ${matchedByTitle} test(s) matched by title only. Add { annotation: { type: 'scenario', description: '<n.m>' } } so renaming a test doesn't break the link.`,
  );
}
if (possibleBugs)
  console.log(`  ! ${possibleBugs} test(s) marked as possible bugs (test.fail): see "Possible bugs" in the plan`);
if (fixmeCount)
  console.log(`  ! ${fixmeCount} test(s) switched off with test.fixme: they don't run, so they can't pass or fail`);
if (RUN) {
  const times = REPEAT > 1 ? ` (each test ${REPEAT} times)` : '';
  console.log(
    runOk ? `  ✓ All tests passed on ${PROJECTS.join(' and ')}${times}` : `  ✗ Some tests failed or were flaky${times}`,
  );
  if (setupFailed) {
    console.log(
      '  ✗ "Log in once" (tests/auth.setup.ts) failed, so the tests that depend on it did not run.\n' +
        '    Look at that failure first. On shared sites it is often the site itself (a bot check, "heavy load",\n' +
        '    too many requests), not the tests: then wait, log it in knowledge/environment-issues.md, and run fewer repeats.',
    );
  }
  if (setupSkipped) {
    console.log(
      '  ! "Log in once" (tests/auth.setup.ts) was skipped: there is no test account yet, so nothing that needs login was really checked.\n' +
        '    Fix: describe how to create accounts in src/app/accounts.ts, or set USER_EMAIL and USER_PASSWORD in .env.',
    );
  }
  for (const id of notRun) console.log(`  ✗ Scenario ${id} has tests, but none of them ran (skipped or fixme)`);
}
for (const p of problems) console.log(`  ✗ ${p}`);
console.log(
  `  → Status: ${status}${!RUN && status === 'generated' && !missing.length && !orphans.length ? ' (add --run to check for green)' : ''}\n`,
);

// ---------------------------------------------------------------- 6. Index

if (UPDATE_INDEX) {
  const indexFile = rel('knowledge', 'pages', 'index.md');
  const lines = fs.readFileSync(indexFile, 'utf8').split('\n');
  const row = lines.findIndex((l) => new RegExp(`^\\|\\s*${page}\\s*\\|`).test(l));
  const summary = [
    plan ? `${covered.size}/${scenarios.length} covered` : '',
    possibleBugs ? `${possibleBugs} possible bug(s)` : '',
    fixmeCount ? `${fixmeCount} fixme` : '',
    setupSkipped ? 'login setup skipped: no test account' : '',
    RUN && REPEAT > 1 && runOk ? `passed ${REPEAT}×` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (row < 0) {
    console.log(`  ! ${page} is not in knowledge/pages/index.md yet, so the index was not changed.`);
  } else {
    const cells = lines[row]
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    // Page | URL | Login | Profile | Page object | Plan | Tests | Status | Notes
    if (cells.length >= 9) {
      const current = cells[7];
      if (current !== 'blocked') cells[7] = status;
      if (plan) cells[5] = `[${page}](../../specs/${page}.plan.md)`;
      if (tests.size) cells[6] = `\`${testDir}\``;
      const freeText = cells[8].replace(/^\[[^\]]*\]\s*/, '');
      cells[8] = [summary ? `[${summary}]` : '', freeText].filter(Boolean).join(' ');
      lines[row] = `| ${cells.join(' | ')} |`;
      fs.writeFileSync(indexFile, lines.join('\n'));
      console.log(`  ✓ Updated knowledge/pages/index.md (Status: ${cells[7]})\n`);
    }
  }
}

process.exit(problems.length || missing.length || orphans.length || runOk === false ? 1 : 0);
