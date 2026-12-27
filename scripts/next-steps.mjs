/**
 * npm run next
 *
 * Looks at the project and prints what to do next, from "connect your site" to
 * "start the AI agents". Setup scripts call it at the end, so a new user always
 * sees the next step. No packages needed: it runs even before "npm install".
 *
 *   node scripts/next-steps.mjs --restart-editor   also says to restart VS Code (after Node.js was installed)
 */
import fs from 'node:fs';

const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');

// Which environment is active? Only TEST_ENV is read from .env, nothing else.
const testEnv = process.env.TEST_ENV ?? read('.env').match(/^\s*TEST_ENV\s*=\s*([\w-]+)/m)?.[1] ?? 'demo';
const connected = !testEnv.startsWith('demo');
const profile = read(`env/${testEnv}.env`);
const startPath = profile.match(/^\s*START_PATH\s*=\s*(\S+)/m)?.[1] ?? '';
const baseUrl = profile.match(/^\s*BASE_URL\s*=\s*(\S+)/m)?.[1]?.concat(startPath === '/' ? '' : startPath);

// Has the user described their app? (Anything besides headings and the hint comments.)
const overview = read('knowledge/app/overview.md')
  .replace(/<!--[\s\S]*?-->/g, '')
  .split('\n')
  .filter((line) => line.trim() && !line.startsWith('#'));
const described = overview.length > 0;

// How many pages are in the backlog, and how many are done?
const rows = read('knowledge/pages/index.md')
  .split('\n')
  .filter((line) => /^\|/.test(line) && !/^\|\s*(Page|-)/.test(line));
const green = rows.filter((line) => /\|\s*green\s*\|/.test(line)).length;

const steps = [];
if (process.argv.includes('--restart-editor')) {
  steps.push({ done: false, text: 'Quit and reopen VS Code, so it (and its AI assistant) can find the new Node.js' });
}
steps.push({
  done: connected,
  text: connected
    ? `Website connected: "${testEnv}" → ${baseUrl ?? 'see env/' + testEnv + '.env'}`
    : 'Connect your website:           npm run setup',
});
steps.push({
  done: described,
  text: described
    ? 'App described in knowledge/app/overview.md'
    : 'Describe your app (10 minutes): knowledge/app/overview.md  (main flows, rules, what tests must never touch)',
});
steps.push({
  done: false, // there is always a next page
  text:
    rows.length === 0
      ? 'Start the AI agents: in Claude Code, or Copilot Chat in Agent mode, type  /what-next'
      : `Pages with passing tests: ${green} of ${rows.length}. In Claude Code or Copilot Chat, type  /what-next`,
});

let current = false;
console.log('\nWhat to do next');
for (const [i, step] of steps.entries()) {
  const mark = step.done ? '✓' : current ? ' ' : '→';
  if (!step.done) current = true;
  console.log(`  ${mark} ${i + 1}. ${step.text}`);
}
console.log('\n  Just looking around?  npm run demo     runs the built-in demo tests');
console.log('  Prefer writing tests by hand?  docs/add-your-site.md');
console.log('  See this list again any time:  npm run next\n');
