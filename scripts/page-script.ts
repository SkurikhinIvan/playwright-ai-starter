/**
 * npm run page-script -- <page>
 *
 * Adds an npm script that runs the tests of one page, for example:
 *   npm run page-script -- order-history   →   npm run test:order-history
 *
 * The page-explorer and test-generator agents call this for every page they work on.
 * Safe to run again: if the script is already there, nothing changes.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
const PACKAGE_JSON = path.join(ROOT, 'package.json');

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const page = process.argv[2]?.trim();
if (!page) fail('Give the page name, for example: npm run page-script -- home');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(page)) {
  fail(`"${page}" is not a valid page name. Use lowercase letters, numbers and dashes, for example order-history.`);
}
if (!fs.existsSync(path.join(ROOT, 'tests', page))) {
  fail(`tests/${page}/ doesn't exist yet. Explore the page first (/explore-page ${page} <url>).`);
}

const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8')) as { scripts: Record<string, string> };
const command = `node scripts/preflight.mjs && playwright test tests/${page}/`;

// Already added (by an earlier run)?
const existing = Object.entries(pkg.scripts).find(([, value]) => value === command);
if (existing) {
  console.log(`✓ Already there: npm run ${existing[0]}`);
  process.exit(0);
}

// "test:<page>", unless a built-in script already uses that name (for example a page called "mobile").
const name = pkg.scripts[`test:${page}`] ? `test:${page}-page` : `test:${page}`;
if (pkg.scripts[name]) fail(`package.json already has a different "${name}" script. Rename the page or the script.`);

// Put it at the end of the "YOUR PAGES" section of package.json (keys starting with "//" are section titles).
// No such section? Then after the last test:* script.
const entries = Object.entries(pkg.scripts);
const keys = entries.map(([key]) => key);
const header = keys.findIndex((key) => key.startsWith('//') && key.includes('YOUR PAGES'));
let insertAt: number;
if (header >= 0) {
  const nextHeader = keys.findIndex((key, i) => i > header && key.startsWith('//'));
  insertAt = nextHeader >= 0 ? nextHeader : keys.length;
} else {
  insertAt = keys.map((key) => key.startsWith('test:')).lastIndexOf(true) + 1;
}
entries.splice(insertAt, 0, [name, command]);
pkg.scripts = Object.fromEntries(entries);

fs.writeFileSync(PACKAGE_JSON, `${JSON.stringify(pkg, null, 2)}\n`);
const examples: [string, string][] = [
  [`npm run ${name}`, 'every browser and device'],
  [`npm run ${name} -- --project=desktop-chrome`, 'one browser (faster)'],
  [`npm run ${name} -- --project=desktop-chrome --headed`, 'watch it run'],
];
const width = Math.max(...examples.map(([cmd]) => cmd.length)) + 3;
console.log(`✓ Added "${name}" to package.json`);
for (const [cmd, what] of examples) console.log(`  ${cmd.padEnd(width)}${what}`);
