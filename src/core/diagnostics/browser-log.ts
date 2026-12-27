/**
 * Browser log: what the browser itself said while a test ran.
 *
 * Collects, for one page:
 *   - console errors and warnings from the site's own JavaScript
 *   - JavaScript errors that nobody caught (the page "crashed" a little)
 *   - requests that failed (no answer, blocked) or answered 400 and above
 *   - a full page crash
 *
 * When a test fails, the framework saves this as browser-log.txt next to the test's
 * screenshot and attaches it to the HTML and Allure reports, so you (and the AI healer)
 * can see "the API answered 500" or "TypeError in app.js" without opening the trace.
 *
 * BROWSER_LOG setting: on-failure (default) | always | off
 */
import type { Page, Request, Response } from '@playwright/test';
import { env } from '../config/env';
import { isBlockedUrl, parseBlockList } from '../config/block-urls';

/** Addresses blocked on purpose (BLOCK_URLS). Their failed requests are not problems. */
const blockList = parseBlockList(env.BLOCK_URLS);
/** How each browser words a request that was blocked on purpose. */
const BLOCKED_ON_PURPOSE = /ERR_BLOCKED_BY_CLIENT|Blocked by Web Inspector/;

const MAX_LINES = 200;
const MAX_LINE_LENGTH = 500;

export interface BrowserLog {
  /** Lines in the order they happened, each starting with the time since the page opened. */
  lines: string[];
  /** How many lines of each kind, for the one-line summary at the top. */
  counts: { console: number; pageErrors: number; failedRequests: number; crashes: number };
  /** Stops listening to the page. */
  stop(): void;
}

export function recordBrowserLog(page: Page): BrowserLog {
  const started = Date.now();
  const log: BrowserLog = {
    lines: [],
    counts: { console: 0, pageErrors: 0, failedRequests: 0, crashes: 0 },
    stop: () => undefined,
  };
  let dropped = 0;

  const add = (kind: string, text: string): void => {
    if (log.lines.length >= MAX_LINES) {
      dropped += 1;
      return;
    }
    const seconds = ((Date.now() - started) / 1000).toFixed(1).padStart(6);
    const oneLine = text.replace(/\s+/g, ' ').trim();
    const short = oneLine.length > MAX_LINE_LENGTH ? `${oneLine.slice(0, MAX_LINE_LENGTH)}…` : oneLine;
    log.lines.push(`${seconds}s  ${kind.padEnd(16)} ${short}`);
  };

  const onConsole = (message: {
    type(): string;
    text(): string;
    location(): { url: string; lineNumber: number };
  }): void => {
    const type = message.type();
    if (type !== 'error' && type !== 'warning') return;
    // Chrome repeats every failed request as "Failed to load resource"; those are already listed as requests.
    if (message.text().startsWith('Failed to load resource')) return;
    // Safari reports blocked ads (BLOCK_URLS) as console errors too.
    if (BLOCKED_ON_PURPOSE.test(message.text())) return;
    log.counts.console += 1;
    const where = message.location()?.url ? ` (${message.location().url}:${message.location().lineNumber})` : '';
    add(`console ${type}`, `${message.text()}${where}`);
  };
  const onPageError = (error: Error): void => {
    log.counts.pageErrors += 1;
    add('page error', `${error.name}: ${error.message}`);
  };
  const onRequestFailed = (request: Request): void => {
    // Requests the framework blocked on purpose (BLOCK_URLS) are not problems.
    if (isBlockedUrl(request.url(), blockList) || BLOCKED_ON_PURPOSE.test(request.failure()?.errorText ?? '')) return;
    log.counts.failedRequests += 1;
    add('request failed', `${request.method()} ${request.url()}  →  ${request.failure()?.errorText ?? 'no answer'}`);
  };
  const onResponse = (response: Response): void => {
    if (response.status() < 400) return;
    log.counts.failedRequests += 1;
    add(`HTTP ${response.status()}`, `${response.request().method()} ${response.url()}`);
  };
  const onCrash = (): void => {
    log.counts.crashes += 1;
    add('page crashed', 'The browser tab crashed (often out of memory, or a browser bug).');
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('requestfailed', onRequestFailed);
  page.on('response', onResponse);
  page.on('crash', onCrash);

  log.stop = () => {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    page.off('requestfailed', onRequestFailed);
    page.off('response', onResponse);
    page.off('crash', onCrash);
    if (dropped) log.lines.push(`… ${dropped} more lines not shown`);
  };
  return log;
}

/** The text of browser-log.txt: a summary line, then every line, or a note that the browser stayed quiet. */
export function formatBrowserLog(log: BrowserLog, testTitle: string): string {
  const { console: c, pageErrors, failedRequests, crashes } = log.counts;
  const summary =
    `${pageErrors} JavaScript error(s), ${failedRequests} failed request(s), ` +
    `${c} console error(s)/warning(s)${crashes ? `, ${crashes} crash(es)` : ''}`;
  return [
    `Browser log for: ${testTitle}`,
    `Summary: ${summary}`,
    '',
    ...(log.lines.length
      ? log.lines
      : ['The browser reported no errors, warnings or failed requests during this test.']),
    '',
  ].join('\n');
}
