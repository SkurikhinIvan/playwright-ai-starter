/**
 * Cleanup registry.
 *
 * Anything a test creates (users, orders, records) registers a cleanup step here.
 * After the test finishes, pass or fail, the steps run in reverse order.
 * A cleanup failure is reported as a warning and never hides the real test result.
 */
import { test } from '@playwright/test';

type CleanupTask = { label: string; run: () => Promise<unknown> };

export class Cleanup {
  private readonly tasks: CleanupTask[] = [];

  /** Register something to undo after the test, e.g. "Delete user jane@...". */
  add(label: string, run: () => Promise<unknown>): void {
    this.tasks.push({ label, run });
  }

  /** Runs all registered tasks, newest first. Called automatically by the fixture. */
  async runAll(): Promise<void> {
    while (this.tasks.length > 0) {
      const task = this.tasks.pop()!;
      try {
        await test.step(`Cleanup: ${task.label}`, task.run);
      } catch (error) {
        test.info().annotations.push({
          type: 'cleanup warning',
          description: `${task.label} failed: ${(error as Error).message.split('\n')[0]}`,
        });
      }
    }
  }
}
