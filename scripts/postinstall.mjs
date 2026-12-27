/**
 * Runs automatically after "npm install".
 * Downloads the browsers Playwright needs (Chromium, Firefox, WebKit),
 * so nobody has to remember "npx playwright install".
 *
 * Skipped on CI (the Playwright Docker image already has the browsers)
 * or when PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD is set.
 */
import { execSync } from 'node:child_process';

if (process.env.CI || process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD) {
  console.log('Skipping browser download (CI or PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD is set).');
  process.exit(0);
}

console.log('\nDownloading test browsers (first time only, about 1–3 minutes)...');
try {
  execSync('npx playwright install chromium firefox webkit', { stdio: 'inherit' });
  if (process.platform === 'linux') {
    console.log('\nOn Linux, browsers may also need system libraries. If tests fail to start, run:');
    console.log('  sudo npx playwright install-deps\n');
  }
} catch {
  // Never fail "npm install" because of a download problem; doctor will explain.
  console.warn('\n⚠ Browsers could not be downloaded automatically.');
  console.warn('  Try again with: npx playwright install --with-deps   (then run: npm run doctor)\n');
}
