/**
 * Flaky-test log.
 *
 * A test is "flaky" when it failed at least once and then passed on a retry.
 * Retries keep CI moving, but flaky tests should be fixed, not hidden.
 * This reporter lists them in reports/flaky/flaky-tests.md (and .json)
 * after every run, and prints a short summary in the terminal.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

interface FlakyEntry {
  title: string;
  file: string;
  project: string;
  attempts: number;
  firstError: string;
}

export default class FlakyReporter implements Reporter {
  private readonly outputFolder: string;
  private readonly flaky = new Map<string, FlakyEntry>();

  constructor(options: { outputFolder?: string } = {}) {
    this.outputFolder = options.outputFolder ?? 'reports/flaky';
  }

  onTestEnd(test: TestCase, _result: TestResult): void {
    if (test.outcome() !== 'flaky') return;
    const project = test.parent.project()?.name ?? 'default';
    const firstFailure = test.results.find((r) => r.status !== 'passed');
    this.flaky.set(`${project}:${test.id}`, {
      title: test.titlePath().slice(3).join(' › ') || test.title,
      file: path.relative(process.cwd(), test.location.file),
      project,
      attempts: test.results.length,
      firstError: (firstFailure?.error?.message ?? 'unknown error').split('\n')[0].slice(0, 200),
    });
  }

  onEnd(_result: FullResult): void {
    fs.mkdirSync(this.outputFolder, { recursive: true });
    const entries = [...this.flaky.values()];
    fs.writeFileSync(
      path.join(this.outputFolder, 'flaky-tests.json'),
      JSON.stringify({ generatedAt: new Date().toISOString(), count: entries.length, tests: entries }, null, 2),
    );

    const lines = [
      '# Flaky tests',
      '',
      `Generated: ${new Date().toISOString()}`,
      '',
      entries.length === 0
        ? 'No flaky tests in this run. 🎉'
        : '| Test | Project | Attempts | First error |\n|---|---|---|---|\n' +
          entries
            .map(
              (e) =>
                `| ${e.title} (${e.file}) | ${e.project} | ${e.attempts} | ${e.firstError.replace(/\|/g, '\\|')} |`,
            )
            .join('\n'),
    ];
    fs.writeFileSync(path.join(this.outputFolder, 'flaky-tests.md'), lines.join('\n') + '\n');

    if (entries.length > 0) {
      console.log(`\n⚠ ${entries.length} flaky test(s). Details: ${this.outputFolder}/flaky-tests.md`);
    }
  }

  printsToStdio(): boolean {
    return false;
  }
}
