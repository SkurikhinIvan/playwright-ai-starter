/**
 * Quick "is the project ready?" check. VS Code runs this when the folder opens
 * (see .vscode/tasks.json). If something is missing, it fixes it.
 */
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(
    `✗ Node.js ${process.versions.node} is too old (need 22.18+). Run ./setup.sh (Mac/Linux) or setup.ps1 (Windows).`,
  );
  process.exit(1);
}

function browsersInstalled() {
  try {
    const require = createRequire(import.meta.url);
    const { chromium, firefox, webkit } = require('@playwright/test');
    return [chromium, firefox, webkit].every((b) => fs.existsSync(b.executablePath()));
  } catch {
    return false;
  }
}

if (fs.existsSync('node_modules/@playwright/test') && browsersInstalled()) {
  console.log('✓ Project is ready.');
  execSync('node scripts/next-steps.mjs', { stdio: 'inherit' });
  process.exit(0);
}

console.log('Setting up the project (first time only)...');
execSync(fs.existsSync('package-lock.json') ? 'npm ci' : 'npm install', { stdio: 'inherit' });
execSync('npm run doctor', { stdio: 'inherit' });
execSync('node scripts/next-steps.mjs', { stdio: 'inherit' });
