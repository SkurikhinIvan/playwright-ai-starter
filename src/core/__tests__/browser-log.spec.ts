/**
 * Self-tests for the browser log (src/core/diagnostics/browser-log.ts).
 * Local pages only: network calls are answered by page.route, nothing leaves the machine.
 */
import { test, expect } from '@playwright/test';
import { formatBrowserLog, recordBrowserLog } from '../diagnostics/browser-log';

test('collects console errors, JavaScript errors and failed requests', async ({ page }) => {
  await page.route('https://app.test/**', async (route) => {
    const url = route.request().url();
    if (url.endsWith('/')) return route.fulfill({ contentType: 'text/html', body: '<h1>Shop</h1>' });
    if (url.endsWith('/missing.json')) return route.fulfill({ status: 404, body: 'not found' });
    return route.abort('connectionrefused');
  });
  await page.goto('https://app.test/');

  const log = recordBrowserLog(page);
  await page.evaluate(() => {
    console.error('Cart total is NaN');
    console.warn('Deprecated API');
    console.log('just information'); // ignored: not an error or warning
    setTimeout(() => {
      throw new TypeError('price is undefined');
    }, 0);
    void fetch('https://app.test/missing.json');
    void fetch('https://app.test/down.json').catch(() => undefined);
  });
  await expect.poll(() => log.counts.failedRequests).toBe(2);
  await expect.poll(() => log.counts.pageErrors).toBe(1);
  log.stop();

  expect(log.counts.console).toBe(2);
  const text = formatBrowserLog(log, 'cart › total');
  expect(text).toContain('Summary: 1 JavaScript error(s), 2 failed request(s), 2 console error(s)/warning(s)');
  expect(text).toContain('Cart total is NaN');
  expect(text).toContain('TypeError: price is undefined');
  expect(text).toContain('HTTP 404');
  expect(text).toContain('/down.json');
  expect(text).not.toContain('just information');
});

test('says so when the browser stayed quiet', async ({ page }) => {
  await page.setContent('<h1>Nothing wrong here</h1>');
  const log = recordBrowserLog(page);
  log.stop();
  expect(formatBrowserLog(log, 'quiet page')).toContain('The browser reported no errors');
});
