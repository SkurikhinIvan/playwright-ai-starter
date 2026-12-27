/**
 * npm run links                        → checks every link and image on the home page
 * npm run links -- /pricing            → checks one page (a path under BASE_URL)
 * npm run links -- --crawl             → follows links on your site, page by page (25 pages at most)
 * npm run links -- --crawl --max-pages 100
 * npm run links -- --internal-only     → skips links to other websites
 *
 * Lists links and images that are broken: "not found" (404, 410), server errors (5xx)
 * or no answer at all. Pages are opened in a real browser, so links that JavaScript
 * draws are found too. Results: console summary + reports/links/links-report.md
 * Exits with an error when something is broken, so CI can fail on it.
 *
 * Polite on purpose (see knowledge/guardrails.md): one page at a time, at most 4 link
 * checks at once, every address checked only once, and it stops by itself when the site
 * starts refusing requests (429, 503, bot checks).
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium, request as playwrightRequest, type APIRequestContext, type Page } from '@playwright/test';
import { env } from '../src/core/config/env';
import { BOT_CHECK } from '../src/core/diagnostics/bot-check';

const args = process.argv.slice(2);
const CRAWL = args.includes('--crawl');
const INTERNAL_ONLY = args.includes('--internal-only');
const maxPagesArg = Number(args[args.indexOf('--max-pages') + 1]);
const MAX_PAGES = CRAWL ? (args.includes('--max-pages') && maxPagesArg > 0 ? Math.floor(maxPagesArg) : 25) : 1;
const startPath = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--max-pages') ?? env.START_PATH;

const CONCURRENCY = 4;
const PAUSE_BETWEEN_PAGES_MS = 500;
const TIMEOUT_MS = 15_000;
const OUTPUT_DIR = 'reports/links';

type Kind = 'link' | 'image';
interface Found {
  url: string;
  kind: Kind;
  pages: Set<string>; // where it was found
}
interface Result {
  url: string;
  kind: Kind;
  status: number | 'no answer';
  verdict: 'ok' | 'broken' | 'blocked';
  pages: string[];
}

class SiteRefusing extends Error {}

const site = new URL(env.BASE_URL);
const sameSite = (u: URL): boolean => u.hostname === site.hostname || u.hostname.endsWith(`.${site.hostname}`);

/** Every link and image on the page, after the page has drawn itself. */
async function collect(page: Page): Promise<{ links: string[]; images: string[] }> {
  return page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a[href]'), (a) => (a as HTMLAnchorElement).href);
    const images: string[] = [];
    for (const img of Array.from(document.images)) {
      if (img.currentSrc || img.src) images.push(img.currentSrc || img.src);
    }
    for (const source of Array.from(document.querySelectorAll('source[srcset], img[srcset]'))) {
      for (const part of (source.getAttribute('srcset') ?? '').split(',')) {
        const candidate = part.trim().split(/\s+/)[0];
        if (candidate) images.push(new URL(candidate, document.baseURI).href);
      }
    }
    return { links, images };
  });
}

/** Only real web addresses: no mailto:, tel:, javascript:, data: or same-page #anchors. */
function normalize(raw: string, kind: Kind): URL | undefined {
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol)) return undefined;
    url.hash = '';
    if (kind === 'link' && INTERNAL_ONLY && !sameSite(url)) return undefined;
    return url;
  } catch {
    return undefined;
  }
}

/** HEAD first (cheap); some servers don't support it, then GET. */
async function statusOf(api: APIRequestContext, url: string): Promise<number | 'no answer'> {
  for (const method of ['HEAD', 'GET'] as const) {
    try {
      const response = await api.fetch(url, { method, timeout: TIMEOUT_MS, maxRedirects: 5 });
      if (method === 'HEAD' && [403, 405, 501].includes(response.status())) continue;
      return response.status();
    } catch {
      if (method === 'GET') return 'no answer';
    }
  }
  return 'no answer';
}

function verdictFor(status: number | 'no answer'): Result['verdict'] {
  if (status === 'no answer') return 'broken';
  if (status === 404 || status === 410 || status >= 500) return 'broken';
  if (status === 401 || status === 403) return 'blocked';
  return 'ok';
}

/** Runs the checks a few at a time. Stops everything if the site starts refusing requests. */
async function checkAll(api: APIRequestContext, items: Found[]): Promise<Result[]> {
  const results: Result[] = [];
  let next = 0;
  let refusals = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const item = items[next++];
      const status = await statusOf(api, item.url);
      const internal = sameSite(new URL(item.url));
      if (internal && (status === 429 || status === 503)) {
        refusals += 1;
        if (refusals >= 3) throw new SiteRefusing(`your site answered ${status} several times`);
      }
      results.push({ url: item.url, kind: item.kind, status, verdict: verdictFor(status), pages: [...item.pages] });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return results;
}

function writeReport(results: Result[], pagesVisited: string[], stoppedEarly?: string): string {
  const broken = results.filter((r) => r.verdict === 'broken');
  const blocked = results.filter((r) => r.verdict === 'blocked');
  const row = (r: Result): string =>
    `| ${r.kind} | ${r.url} | ${r.status} | ${r.pages.slice(0, 3).join('<br>')}${r.pages.length > 3 ? ` (+${r.pages.length - 3})` : ''} |`;
  const lines = [
    `# Link check: ${env.BASE_URL}`,
    '',
    `Checked on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · environment "${env.TEST_ENV}"`,
    `Pages visited: ${pagesVisited.length} · links and images checked: ${results.length} · broken: ${broken.length} · needs login or blocked: ${blocked.length}`,
    ...(stoppedEarly ? ['', `**Stopped early:** ${stoppedEarly}. Wait a while before running it again.`] : []),
    '',
    '## Broken',
    '',
    ...(broken.length
      ? ['| Type | Address | Status | Found on |', '|---|---|---|---|', ...broken.map(row)]
      : ['None.']),
    '',
    '## Needs login or blocked (401 / 403)',
    '',
    'Not counted as broken: the address may only work when logged in, or the other site blocks automated checks.',
    '',
    ...(blocked.length
      ? ['| Type | Address | Status | Found on |', '|---|---|---|---|', ...blocked.map(row)]
      : ['None.']),
    '',
    '## Pages visited',
    '',
    ...pagesVisited.map((p) => `- ${p}`),
    '',
  ];
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const file = path.join(OUTPUT_DIR, 'links-report.md');
  fs.writeFileSync(file, lines.join('\n'));
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'links-report.json'),
    JSON.stringify({ pagesVisited, results, stoppedEarly }, null, 2),
  );
  return file;
}

async function main(): Promise<void> {
  const start = new URL(startPath, env.BASE_URL).href;
  console.log(`\nChecking links ${CRAWL ? `on up to ${MAX_PAGES} pages, starting at` : 'on'} ${start}\n`);

  const browser = await chromium.launch();
  const context = await browser.newContext({ ignoreHTTPSErrors: env.IGNORE_HTTPS_ERRORS });
  const page = await context.newPage();
  const api = await playwrightRequest.newContext({
    ignoreHTTPSErrors: env.IGNORE_HTTPS_ERRORS,
    extraHTTPHeaders: { 'user-agent': 'playwright-ai-starter link check' },
  });

  const found = new Map<string, Found>();
  const queue = [start];
  const visited: string[] = [];
  let stoppedEarly: string | undefined;

  try {
    while (queue.length && visited.length < MAX_PAGES) {
      const url = queue.shift()!;
      if (visited.includes(url)) continue;
      visited.push(url);
      console.log(`  Reading ${url}`);
      const response = await page.goto(url, { timeout: 30_000 }).catch(() => null);
      if (response && [429, 503].includes(response.status()))
        throw new SiteRefusing(`your site answered ${response.status()}`);
      const text = await page
        .locator('body')
        .innerText({ timeout: 2_000 })
        .catch(() => '');
      if (BOT_CHECK.test(text)) throw new SiteRefusing('your site showed a bot check or a "heavy load" page');

      const { links, images } = await collect(page);
      for (const [raw, kind] of [
        ...links.map((l) => [l, 'link'] as const),
        ...images.map((i) => [i, 'image'] as const),
      ]) {
        const u = normalize(raw, kind);
        if (!u) continue;
        const entry = found.get(u.href) ?? { url: u.href, kind, pages: new Set<string>() };
        entry.pages.add(url);
        found.set(u.href, entry);
        // Crawl: follow links to other pages of your own site.
        if (CRAWL && kind === 'link' && sameSite(u) && !visited.includes(u.href) && !queue.includes(u.href))
          queue.push(u.href);
      }
      if (queue.length) await page.waitForTimeout(PAUSE_BETWEEN_PAGES_MS); // a short pause between pages, to be polite
    }

    console.log(`\n  Checking ${found.size} links and images (at most ${CONCURRENCY} at a time)...`);
    const results = await checkAll(api, [...found.values()]);
    report(results, visited);
  } catch (error) {
    if (!(error instanceof SiteRefusing)) throw error;
    stoppedEarly = error.message;
    console.log(`\n  ⚠ Stopped early: ${stoppedEarly}.`);
    report([], visited, stoppedEarly);
  } finally {
    await api.dispose();
    await browser.close();
  }

  function report(results: Result[], pages: string[], stopped?: string): void {
    const file = writeReport(results, pages, stopped);
    const broken = results.filter((r) => r.verdict === 'broken');
    console.log('');
    for (const r of broken)
      console.log(`  ✗ ${r.kind === 'image' ? 'Image' : 'Link '} ${r.status}  ${r.url}\n      found on ${r.pages[0]}`);
    console.log(
      `\n  ${broken.length ? '✗' : '✓'} ${results.length} checked on ${pages.length} page(s): ${broken.length} broken, ` +
        `${results.filter((r) => r.verdict === 'blocked').length} need login or blocked.`,
    );
    console.log(`  Full list: ${file}\n`);
    process.exitCode = broken.length || stopped ? 1 : 0;
  }
}

void main();
