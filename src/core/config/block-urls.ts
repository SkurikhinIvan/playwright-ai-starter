/**
 * Addresses the test browser never loads (BLOCK_URLS), for example ads that cover buttons,
 * move the page around while a test clicks, or slow every page down.
 *
 * BLOCK_URLS is a comma-separated list. Each entry blocks a request when the request's host
 * is that host or ends with it ("doubleclick.net" also blocks "googleads.g.doubleclick.net"),
 * or, for entries with a "/", when the address contains the entry.
 *
 * Never use it to get around a CAPTCHA or other bot protection. Ask your team to allowlist
 * test traffic instead (docs/troubleshooting.md).
 */

/** Ad and tracking hosts that setup offers to block when it finds them on your site. */
export const COMMON_AD_HOSTS = [
  'googlesyndication.com',
  'doubleclick.net',
  'adservice.google.com',
  'googletagservices.com',
  'fundingchoicesmessages.google.com',
];

/** Turns "a.com, b.com/ads" into ["a.com", "b.com/ads"]. */
export function parseBlockList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

/** True when the address matches an entry of the block list. */
export function isBlockedUrl(url: URL | string, blockList: readonly string[]): boolean {
  if (blockList.length === 0) return false;
  const address = typeof url === 'string' ? safeUrl(url) : url;
  if (!address || !address.protocol.startsWith('http')) return false;
  const host = address.hostname.toLowerCase();
  const full = address.href.toLowerCase();
  return blockList.some((entry) =>
    entry.includes('/') ? full.includes(entry) : host === entry || host.endsWith(`.${entry}`),
  );
}

/** True when the HTML loads one of the common ad hosts. */
export function findsAds(html: string): boolean {
  return COMMON_AD_HOSTS.some((host) => html.toLowerCase().includes(host));
}

function safeUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}
