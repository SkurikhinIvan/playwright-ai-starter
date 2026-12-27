/**
 * Runs once before all tests.
 * - Says which environment and website this run tests, so a wrong TEST_ENV is obvious at once.
 * - Clears last run's Allure results so the report only shows this run.
 *   (Trend history is kept separately by "npm run report:allure".)
 */
import fs from 'node:fs';
import { env } from './env';

export default function globalSetup(): void {
  console.log(
    `▶ Testing environment "${env.TEST_ENV}": ${env.BASE_URL}${env.START_PATH === '/' ? '' : env.START_PATH}${env.READ_ONLY ? ' (read-only)' : ''}`,
  );

  // On CI each shard starts clean anyway; locally, old results would pile up.
  if (!process.env.CI) fs.rmSync('reports/allure-results', { recursive: true, force: true });
}
