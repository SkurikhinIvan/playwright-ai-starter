/**
 * Self-tests for BLOCK_URLS (src/core/config/block-urls.ts).
 * Local pages only: every request is answered by page.route, nothing leaves the machine.
 */
import { test, expect } from '@playwright/test';
import { findsAds, isBlockedUrl, parseBlockList } from '../config/block-urls';

test('matches a host, its subdomains, and address parts with a slash', () => {
  const list = parseBlockList(' doubleclick.net, Example.com/ads ,');
  expect(list).toEqual(['doubleclick.net', 'example.com/ads']);

  expect(isBlockedUrl('https://doubleclick.net/x.js', list)).toBe(true);
  expect(isBlockedUrl('https://googleads.g.doubleclick.net/pagead/ads', list)).toBe(true);
  expect(isBlockedUrl('https://notdoubleclick.net/x.js', list)).toBe(false);
  expect(isBlockedUrl('https://example.com/ads/banner.png', list)).toBe(true);
  expect(isBlockedUrl('https://example.com/app/login', list)).toBe(false);
  expect(isBlockedUrl('data:text/plain,doubleclick.net', list)).toBe(false);
  expect(isBlockedUrl('https://doubleclick.net/', [])).toBe(false);
});

test('finds common ad scripts in page HTML', () => {
  expect(findsAds('<script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js">')).toBe(true);
  expect(findsAds('<h1>Shop</h1>')).toBe(false);
});

test('a blocked address never reaches the page', async ({ page }) => {
  const list = parseBlockList('ads.test');
  const loaded: string[] = [];
  // A stand-in for the internet: answers every request it receives.
  await page.context().route('https://**/*', async (route) => {
    loaded.push(new URL(route.request().url()).hostname);
    await route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  });
  // The blocking rule, as the context fixture adds it. Routes added later run first.
  await page.context().route(
    (url) => isBlockedUrl(url, list),
    (route) => route.abort('blockedbyclient'),
  );

  await page.setContent('<img src="https://ads.test/banner.svg"><img src="https://app.test/logo.svg">');
  await expect.poll(() => loaded).toContain('app.test');
  expect(loaded).not.toContain('ads.test');
});
