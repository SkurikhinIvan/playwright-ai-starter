/**
 * Runs before every test command (see package.json) and takes a moment.
 * If something the framework needs is missing, it stops and lists exactly what,
 * with one command that installs everything.
 *
 * Plain JavaScript with no dependencies, so it works even before "npm install".
 * Skip it with PREFLIGHT_SKIP=1 (not recommended).
 *
 * Which browsers to check (default: all three):
 *   node scripts/preflight.mjs --browsers=chromium          only Chromium (e.g. desktop Chrome runs)
 *   node scripts/preflight.mjs --browsers=chromium,webkit   phones and tablets
 *   node scripts/preflight.mjs --browsers=none              no browser needed (API tests, reports)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

if (process.env.PREFLIGHT_SKIP) process.exit(0);

const browsersArg = process.argv.find((a) => a.startsWith('--browsers='))?.split('=')[1] ?? 'chromium,firefox,webkit';
const wantedBrowsers = browsersArg === 'none' ? [] : browsersArg.split(',').map((b) => b.trim());

const missing = [];

// 1. Node.js
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  missing.push(`Node.js 22.18 or newer (you have ${process.versions.node})`);
}

// 2. Project packages, at the version package.json asks for
const require = createRequire(path.resolve('package.json'));
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const wanted = (pkg.devDependencies ?? {})['@playwright/test']?.replace(/^[\^~]/, '');
let installed;
try {
  installed = require('@playwright/test/package.json').version;
} catch {
  missing.push('Project packages (the node_modules folder)');
}
if (installed && wanted && installed !== wanted) {
  missing.push(`Up-to-date packages (Playwright ${wanted} is required, ${installed} is installed)`);
}

// 3. Test browsers
if (installed) {
  try {
    const { chromium, firefox, webkit } = require('@playwright/test');
    for (const [id, name, browser] of [
      ['chromium', 'Chromium test browser', chromium],
      ['firefox', 'Firefox test browser', firefox],
      ['webkit', 'WebKit test browser (Safari engine)', webkit],
    ]) {
      if (wantedBrowsers.includes(id) && !fs.existsSync(browser.executablePath())) missing.push(name);
    }
  } catch {
    missing.push('Playwright test browsers');
  }
}

if (missing.length === 0) process.exit(0);

const isWindows = process.platform === 'win32';
console.error(`
✗ Tests can't run yet. This computer is missing:
${missing.map((m) => `   • ${m}`).join('\n')}

  Install everything with one command, from the project folder:
     ${isWindows ? 'powershell -ExecutionPolicy Bypass -File setup.ps1' : './setup.sh'}

  It takes a few minutes the first time. Then run your tests again.
`);
process.exit(1);
