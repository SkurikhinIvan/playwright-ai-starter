/**
 * After every local run:
 *   1. builds the Allure report as ONE self-contained HTML file: reports/allure-report.html
 *   2. opens it in your default browser (turn off with ALLURE_AUTO_OPEN=false)
 *
 * - One file: open it with a double-click, attach it to an email or a ticket.
 * - Trend history is kept between runs (reports/allure-history.jsonl).
 * - Never runs on CI (the CI "report" job builds one merged report instead),
 *   and never opens during `--list` or UI mode.
 * - Skipped when no person is watching: when an AI agent runs the tests (Claude Code sets
 *   CLAUDECODE, the MCP server sets ALLURE_ENABLED=false) or the output isn't a terminal.
 *   Agents run tests dozens of times per page; a browser tab for each would be a nuisance.
 *   Build it any time with: npm run report:allure
 *
 * Must be listed AFTER 'allure-playwright' in playwright.config.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import type { FullResult, Reporter } from '@playwright/test/reporter';
import { env } from '../config/env';

export default class AllureSingleFileReporter implements Reporter {
  constructor(private readonly options: { resultsDir?: string; outputFile?: string } = {}) {}

  onEnd(_result: FullResult): void {
    if (!shouldBuild()) return;
    const resultsDir = this.options.resultsDir ?? 'reports/allure-results';
    const outputFile = this.options.outputFile ?? 'reports/allure-report.html';
    if (!fs.existsSync(resultsDir)) return;

    try {
      execSync(`npx allure generate ${resultsDir} --clean`, { stdio: 'pipe' });
      fs.copyFileSync(path.join('reports', 'allure-report', 'index.html'), outputFile);
    } catch (error) {
      console.warn(`\n⚠ Allure report was not built: ${(error as Error).message.split('\n')[0]}`);
      return;
    }

    const autoOpen = env.ALLURE_AUTO_OPEN && !process.argv.includes('--ui');
    console.log(`\nAllure report: ${outputFile}${autoOpen ? ' (opening in your browser)' : ''}`);
    if (autoOpen) openInBrowser(path.resolve(outputFile));
  }

  printsToStdio(): boolean {
    return false;
  }
}

/** Build only for a person at a terminal: not on CI, not for --list, not when an AI agent runs the tests. */
function shouldBuild(): boolean {
  const personWatching = !!process.stdout.isTTY && !process.env.CLAUDECODE && !process.env.AI_AGENT;
  return !process.env.CI && !process.argv.includes('--list') && personWatching;
}

/** Opens a file in the default browser without making the test run wait for it. */
function openInBrowser(file: string): void {
  const [command, args] =
    process.platform === 'darwin'
      ? ['open', [file]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '""', file]]
        : ['xdg-open', [file]];
  const child = spawn(command, args, { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log(`Could not open a browser automatically. Open ${file} yourself.`));
  child.unref();
}
