/**
 * npm run record                     → opens your site (BASE_URL) and records your clicks as test code
 * npm run record -- /products        → starts on another page of your site
 * npm run record -- --logged-in      → starts logged in, with the session saved by tests/auth.setup.ts
 *
 * The recording is saved to tests/.scratch/recording.spec.ts (ignored by git, never run by
 * normal test runs). Then ask your AI assistant to turn it into project code:
 *   /from-recording <page>
 * which moves the locators into the page object and writes a proper test (see knowledge/workflow.md).
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../src/core/config/env';

const args = process.argv.slice(2);
const loggedIn = args.includes('--logged-in');
const startPath = args.find((a) => !a.startsWith('--')) ?? env.START_PATH;
const url = new URL(startPath, env.BASE_URL).href;
const output = path.join('tests', '.scratch', 'recording.spec.ts');
const session = path.join('.auth', 'user.json');

if (loggedIn && !fs.existsSync(session)) {
  console.error(`✗ No saved login yet (${session}). Run: npx playwright test --project=setup, then try again.`);
  process.exit(1);
}
if (fs.existsSync(output)) {
  fs.copyFileSync(output, `${output}.previous`);
  console.log(`(Your previous recording was kept as ${output}.previous)`);
}
fs.mkdirSync(path.dirname(output), { recursive: true });

console.log(`\nRecording on ${url}`);
console.log('Click through the flow in the browser window. Close the window when you are done.\n');

const cli = path.join('node_modules', '@playwright', 'test', 'cli.js');
const result = spawnSync(
  process.execPath,
  [
    cli,
    'codegen',
    url,
    '--target=playwright-test',
    `--output=${output}`,
    `--test-id-attribute=${env.TEST_ID_ATTRIBUTE}`,
    ...(env.LOCALE ? [`--lang=${env.LOCALE}`] : []),
    ...(env.TIMEZONE ? [`--timezone=${env.TIMEZONE}`] : []),
    ...(env.IGNORE_HTTPS_ERRORS ? ['--ignore-https-errors'] : []),
    ...(loggedIn ? [`--load-storage=${session}`] : []),
  ],
  { stdio: 'inherit' },
);

if (result.status !== 0 || !fs.existsSync(output)) {
  console.error('\n✗ Nothing was recorded.');
  process.exit(result.status ?? 1);
}
console.log(`\n✓ Saved your recording to ${output}`);
console.log('  Next: ask your AI assistant  /from-recording <page>  (for example /from-recording checkout)');
console.log("  It turns the recording into page-object methods and a test that follows this project's rules.\n");
