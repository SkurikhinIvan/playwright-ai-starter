/**
 * npm run report:allure
 *
 * Opens the single-file Allure report (reports/allure-report.html), which is
 * built automatically after every run. If it's missing but results exist,
 * builds it first. Allure 3 runs on Node.js only: no Java needed.
 */
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const FILE = 'reports/allure-report.html';

if (!fs.existsSync(FILE)) {
  if (!fs.existsSync('reports/allure-results')) {
    console.error('✗ No Allure results yet. Run some tests first (e.g. npm run demo).');
    process.exit(1);
  }
  execSync('npx allure generate reports/allure-results --clean', { stdio: 'inherit' });
  fs.copyFileSync('reports/allure-report/index.html', FILE);
}

if (process.argv.includes('--no-open')) {
  console.log(`Allure report: ${FILE}`);
} else {
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start ""' : 'xdg-open';
  execSync(`${opener} "${FILE}"`);
  console.log(`Opened ${FILE}`);
}
