/**
 * npm run lighthouse                 → checks LIGHTHOUSE_PATHS on BASE_URL (mobile)
 * npm run lighthouse -- --desktop    → desktop settings
 * npm run lighthouse -- /pricing     → check specific pages
 * npm run lighthouse -- --strict     → exit with an error if a score is below budget
 *
 * Prints a quick summary (scores + Core Web Vitals) and saves the full
 * Lighthouse HTML report for each page in reports/lighthouse/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import * as chromeLauncher from 'chrome-launcher';
import { env } from '../src/core/config/env';

interface PageResult {
  url: string;
  scores: Record<string, number>;
  metrics: Record<string, string>;
  report: string;
}

const BUDGETS: Record<string, number> = {
  performance: env.LH_MIN_PERFORMANCE,
  accessibility: env.LH_MIN_ACCESSIBILITY,
  'best-practices': env.LH_MIN_BEST_PRACTICES,
  seo: env.LH_MIN_SEO,
};

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const desktop = args.includes('--desktop');
  const strict = args.includes('--strict');
  const paths = args.filter((a) => !a.startsWith('--'));
  const targets = (paths.length ? paths : env.LIGHTHOUSE_PATHS.split(',')).map((p) =>
    new URL(p.trim(), env.BASE_URL).toString(),
  );

  const { default: lighthouse } = await import('lighthouse');
  const chrome = await chromeLauncher.launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
  });

  const outDir = path.join('reports', 'lighthouse');
  fs.mkdirSync(outDir, { recursive: true });
  const results: PageResult[] = [];

  try {
    for (const url of targets) {
      process.stdout.write(`Checking ${url} (${desktop ? 'desktop' : 'mobile'}) ... `);
      const runner = await lighthouse(
        url,
        { port: chrome.port, output: 'html', logLevel: 'error' },
        desktop
          ? {
              extends: 'lighthouse:default',
              settings: {
                formFactor: 'desktop',
                screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
                throttlingMethod: 'simulate',
              },
            }
          : undefined,
      );
      if (!runner) throw new Error(`Lighthouse returned no result for ${url}`);
      const { lhr } = runner;
      const slug = new URL(url).pathname.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home';
      const file = path.join(outDir, `${slug}-${desktop ? 'desktop' : 'mobile'}.html`);
      fs.writeFileSync(file, runner.report as string);

      const score = (id: string) => Math.round((lhr.categories[id]?.score ?? 0) * 100);
      const metric = (id: string) => lhr.audits[id]?.displayValue ?? 'n/a';
      results.push({
        url,
        scores: {
          performance: score('performance'),
          accessibility: score('accessibility'),
          'best-practices': score('best-practices'),
          seo: score('seo'),
        },
        metrics: {
          'First Contentful Paint': metric('first-contentful-paint'),
          'Largest Contentful Paint': metric('largest-contentful-paint'),
          'Total Blocking Time': metric('total-blocking-time'),
          'Cumulative Layout Shift': metric('cumulative-layout-shift'),
          'Speed Index': metric('speed-index'),
        },
        report: file,
      });
      console.log('done');
    }
  } finally {
    chrome.kill();
  }

  // Summary
  let belowBudget = 0;
  for (const r of results) {
    console.log(`\n${r.url}`);
    for (const [name, value] of Object.entries(r.scores)) {
      const ok = value >= BUDGETS[name];
      if (!ok) belowBudget++;
      console.log(`  ${ok ? '✓' : '✗'} ${name.padEnd(15)} ${String(value).padStart(3)}  (budget ${BUDGETS[name]})`);
    }
    for (const [name, value] of Object.entries(r.metrics)) console.log(`    ${name.padEnd(26)} ${value}`);
    console.log(`  Full report: ${r.report}`);
  }

  fs.writeFileSync(
    path.join(outDir, 'summary.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), desktop, budgets: BUDGETS, results }, null, 2),
  );
  console.log(
    `\n${belowBudget === 0 ? '✓ All scores meet the budgets.' : `✗ ${belowBudget} score(s) below budget.`} Budgets live in env/${env.TEST_ENV}.env (LH_MIN_*).`,
  );
  if (strict && belowBudget > 0) process.exit(1);
}

main().catch((error: Error) => {
  console.error(`\n✗ Lighthouse failed: ${error.message}`);
  process.exit(1);
});
