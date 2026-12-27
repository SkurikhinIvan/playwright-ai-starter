/**
 * npm run setup
 *
 * Asks a few questions about YOUR website and creates an environment profile
 * (env/<name>.env), plus .env for passwords. No code changes needed.
 * Safe to run again: it keeps everything else in .env and asks before replacing a profile.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { countTestIds, mostUsed, TEST_ID_CANDIDATES } from './lib/test-ids';
import { COMMON_AD_HOSTS, findsAds } from '../src/core/config/block-urls';

const yes = (answer: string): boolean => answer.trim().toLowerCase().startsWith('y');

/** Asks for a password without showing what is typed. */
async function askHidden(question: string): Promise<string> {
  if (!input.isTTY) {
    const rl = readline.createInterface({ input, output });
    const answer = await rl.question(question);
    rl.close();
    return answer.trim();
  }
  output.write(question);
  return new Promise((resolve) => {
    let value = '';
    input.setRawMode(true);
    input.resume();
    const onData = (chunk: Buffer): void => {
      for (const char of chunk.toString('utf8')) {
        if (char === '\r' || char === '\n') {
          input.setRawMode(false);
          input.pause();
          input.off('data', onData);
          output.write('\n');
          resolve(value.trim());
          return;
        }
        if (char === '\u0003') process.exit(1); // Ctrl+C
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else value += char;
      }
    };
    input.on('data', onData);
  });
}

/** Updates some keys in .env and keeps every other line as it is. */
function mergeEnvFile(values: Record<string, string | undefined>): void {
  const lines = fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').split('\n') : [];
  if (lines.length) fs.copyFileSync('.env', '.env.backup');
  for (const [key, value] of Object.entries(values)) {
    const at = lines.findIndex((l) => new RegExp(`^\\s*#?\\s*${key}=`).test(l));
    const line = value === undefined ? `# ${key}=` : `${key}=${value}`;
    if (at >= 0) lines[at] = line;
    else lines.push(line);
  }
  fs.writeFileSync('.env', `${lines.filter((l, i) => l !== '' || i < lines.length - 1).join('\n')}\n`);
}

async function main(): Promise<void> {
  let rl = readline.createInterface({ input, output });
  const ask = async (question: string, fallback = ''): Promise<string> => {
    const answer = (await rl.question(`${question}${fallback ? ` (${fallback})` : ''}: `)).trim();
    return answer || fallback;
  };

  console.log("\nLet's connect the framework to your website. Press Enter to accept the value in brackets.\n");

  const name = (await ask('Name for this environment (e.g. dev, staging, qa)', 'dev'))
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-');
  // The example profiles that ship with the framework (BASE_URL on example.com) are replaced
  // without asking. A profile you already connected to a real site is only replaced if you say so.
  const existing = fs.existsSync(`env/${name}.env`) ? fs.readFileSync(`env/${name}.env`, 'utf8') : undefined;
  const isExample = !!existing && /^BASE_URL=https?:\/\/([\w-]+\.)*example\.com\b/m.test(existing);
  if (existing && !isExample && !yes(await ask(`env/${name}.env is already set up. Replace it? (y/n)`, 'n'))) {
    console.log('Nothing changed. Run "npm run setup" again with another name.');
    rl.close();
    return;
  }

  // Website: BASE_URL is the address part (https://shop.example.com), so tests can use paths like "/login".
  // An app that lives under a path (https://example.com/app) also gets START_PATH=/app: tests and agents start there.
  let baseUrl = await ask('Website URL (the page your app starts on)', 'https://www.example.com');
  let startPath = '/';
  try {
    const url = new URL(baseUrl.includes('://') ? baseUrl : `https://${baseUrl}`);
    baseUrl = url.origin;
    startPath = url.pathname.replace(/\/+$/, '') || '/';
    if (startPath !== '/')
      console.log(`  Your app starts at ${startPath}: tests and agents will open ${baseUrl}${startPath} first.`);
  } catch {
    console.log(`  ! "${baseUrl}" doesn't look like a web address. Fix BASE_URL in env/${name}.env later.`);
  }
  const appUrl = new URL(startPath, `${baseUrl}/`).href;
  const apiUrl = await ask('API URL, if your app has one (leave empty if not)');

  // Test id attribute: look at the site instead of guessing.
  const counts = await countTestIds(appUrl);
  const best = mostUsed(counts);
  if (best) console.log(`  Found ${best.count} elements with ${best.attribute} on the home page.`);
  else if (counts)
    console.log(
      "  No test ids found on the home page. That's common; the AI agents check every page as they explore it.",
    );
  const testId = await ask(
    `Test id attribute your developers use (${TEST_ID_CANDIDATES.join(', ')})`,
    best?.attribute ?? 'data-testid',
  );

  const readOnly = yes(await ask('Is this production, or shared data that tests must not change? (y/n)', 'n'));

  // Test account: created on the fly when the site allows it, so there is nothing to maintain.
  let email: string | undefined;
  let password: string | undefined;
  // Ads: they cover buttons, move the page while tests click, and slow every page down.
  let blockUrls = '';
  const html = await fetch(appUrl, { signal: AbortSignal.timeout(15_000) })
    .then((r) => r.text())
    .catch(() => '');
  if (findsAds(html)) {
    console.log('  Found ads on this page (Google ads). They can cover buttons and slow tests down.');
    if (yes(await ask('Block ads in the test browser? (y/n)', 'y'))) blockUrls = COMMON_AD_HOSTS.join(',');
  }

  let accountMode = 'auto';
  if (yes(await ask('Do tests need to log in? (y/n)', 'y'))) {
    const canSignUp =
      !readOnly && yes(await ask('Can visitors create their own account on your site (sign up)? (y/n)', 'y'));
    if (canSignUp) {
      console.log(
        '  Good: the framework will create a throwaway account for each test run and delete it afterwards,\n' +
          '  so there is no password to keep. The AI agents set this up when they explore your sign-up page.',
      );
    }
    if (!canSignUp || yes(await ask('Also use an existing test account? (y/n)', 'n'))) {
      email = (await ask('Test account email or username (use a dedicated test account)')) || undefined;
      rl.close();
      password = (await askHidden('Test account password (hidden, saved only in .env): ')) || undefined;
      rl = readline.createInterface({ input, output });
      if (canSignUp && email) accountMode = 'env';
    }
  }

  const profile = [
    `# Created by "npm run setup" on ${new Date().toISOString().slice(0, 10)}`,
    `BASE_URL=${baseUrl}`,
    `START_PATH=${startPath}`,
    `API_URL=${apiUrl}`,
    'TEST_DIR=tests',
    `TEST_ID_ATTRIBUTE=${testId}`,
    `READ_ONLY=${readOnly}`,
    'DB_CLIENT=none',
    `LIGHTHOUSE_PATHS=${startPath}`,
    `LOAD_PATHS=${startPath}`,
    ...(blockUrls ? [`BLOCK_URLS=${blockUrls}`] : []),
    '',
  ].join('\n');
  fs.writeFileSync(`env/${name}.env`, profile);

  mergeEnvFile({
    TEST_ENV: name,
    TEST_ACCOUNT: accountMode === 'auto' ? undefined : accountMode,
    USER_EMAIL: email,
    USER_PASSWORD: password,
  });
  console.log(`\n✓ Created env/${name}.env and updated .env (TEST_ENV=${name}). Other lines in .env were kept.`);

  // Git: the workflow says "review, then commit" after every page.
  let gitRepo = true;
  try {
    execSync('git rev-parse --is-inside-work-tree', { stdio: 'ignore' });
  } catch {
    gitRepo = false;
  }
  if (!gitRepo) {
    let hasGit = true;
    try {
      execSync('git --version', { stdio: 'ignore' });
    } catch {
      hasGit = false;
    }
    if (
      hasGit &&
      yes(await ask('Turn this folder into a Git repository, so you can save your work step by step? (y/n)', 'y'))
    ) {
      execSync('git init -q', { stdio: 'inherit' });
      try {
        execSync('git add -A && git commit -q -m "Start from playwright-ai-starter"', { stdio: 'ignore' });
        console.log('✓ Git repository created with a first commit.');
      } catch {
        console.log(
          '✓ Git repository created. Git needs your name before the first commit:\n' +
            '    git config --global user.name "Your Name" && git config --global user.email you@example.com',
        );
      }
    }
  }
  rl.close();

  console.log('\nChecking your site...');
  try {
    execSync('npm run -s doctor', { stdio: 'inherit' });
  } catch {
    // doctor already printed what to fix
  }
  execSync('node scripts/next-steps.mjs', { stdio: 'inherit' });
}

void main();
