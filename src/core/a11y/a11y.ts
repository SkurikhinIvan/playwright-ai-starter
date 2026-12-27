/**
 * Accessibility checks with axe-core (WCAG 2.0, 2.1 and 2.2, levels A and AA).
 *
 * - Fails the test on serious and critical issues by default.
 * - Attaches the full axe report to the test, so you can read every finding
 *   in the HTML or Allure report.
 * - Known issues can be listed with a ticket link, so the test still guards
 *   against NEW problems while the old ones wait for a fix.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

export interface A11yOptions {
  /** Limit the scan to part of the page, e.g. 'main' or '#checkout-form'. */
  include?: string;
  /** Leave parts of the page out, e.g. third-party chat widgets. */
  exclude?: string[];
  /** Lowest impact level that fails the test. Default: 'serious'. */
  failOn?: Impact;
  /** Rules that are already known and tracked, with a reason or ticket link. */
  knownIssues?: Record<string, string>;
}

const ORDER: Impact[] = ['minor', 'moderate', 'serious', 'critical'];
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export async function expectNoA11yViolations(page: Page, options: A11yOptions = {}): Promise<void> {
  await test.step('Accessibility scan (axe-core, WCAG A/AA)', async () => {
    // `as never` bridges a small type mismatch between axe's bundled Playwright types and ours.
    let builder = new AxeBuilder({ page: page as never }).withTags(WCAG_TAGS);
    if (options.include) builder = builder.include(options.include);
    for (const selector of options.exclude ?? []) builder = builder.exclude(selector);

    const results = await builder.analyze();
    await test.info().attach('axe-results.json', {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    });

    const threshold = ORDER.indexOf(options.failOn ?? 'serious');
    const known = options.knownIssues ?? {};
    const blocking = results.violations.filter(
      (v) => ORDER.indexOf((v.impact ?? 'minor') as Impact) >= threshold && !(v.id in known),
    );

    for (const [rule, reason] of Object.entries(known)) {
      if (results.violations.some((v) => v.id === rule)) {
        test.info().annotations.push({ type: 'known a11y issue', description: `${rule}: ${reason}` });
      }
    }

    const summary = blocking
      .map((v) => `  • [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} element(s))\n    ${v.helpUrl}`)
      .join('\n');
    expect(blocking.length, `Accessibility problems found:\n${summary}\n`).toBe(0);
  });
}
