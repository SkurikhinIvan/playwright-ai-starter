/**
 * "Is it there within X seconds?" checks that return true/false instead of failing.
 *
 * Use them for things that MAY appear: cookie banners, promo popups, a collapsed
 * mobile menu. Playwright's own isVisible() answers instantly and does not wait,
 * which is flaky while a page is still rendering.
 *
 * For things that MUST appear, use a normal assertion instead:
 *   await expect(locator).toBeVisible();
 */
import type { Locator } from '@playwright/test';

/** Waits up to `timeout` ms for the element to be visible. Returns true or false. */
export async function isVisibleWithin(locator: Locator, timeout = 3_000): Promise<boolean> {
  try {
    await locator.first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

/** Waits up to `timeout` ms for the element to be hidden or gone. Returns true or false. */
export async function isHiddenWithin(locator: Locator, timeout = 3_000): Promise<boolean> {
  try {
    await locator.first().waitFor({ state: 'hidden', timeout });
    return true;
  } catch {
    return false;
  }
}

/** Clicks the element only if it shows up within `timeout` ms (e.g. "Accept cookies"). */
export async function clickIfVisible(locator: Locator, timeout = 3_000): Promise<boolean> {
  if (!(await isVisibleWithin(locator, timeout))) return false;
  await locator.first().click();
  return true;
}
