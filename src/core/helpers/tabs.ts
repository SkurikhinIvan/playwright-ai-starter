/**
 * New tabs and popups.
 *
 *   const docsTab = await openNewTab(page, () => page.getByRole('link', { name: 'Docs' }).click());
 *   await expect(docsTab).toHaveTitle(/Documentation/);
 *   await docsTab.close();
 *
 * The listener is started BEFORE the click, so a fast-opening tab is never missed.
 */
import type { Page } from '@playwright/test';
import { step } from '../utils/step';

/** Runs `action` (e.g. a click) and returns the new tab it opens, once it has loaded. */
export async function openNewTab(page: Page, action: () => Promise<unknown>, timeout = 10_000): Promise<Page> {
  return step('Open a new tab', async () => {
    const [newTab] = await Promise.all([page.context().waitForEvent('page', { timeout }), action()]);
    await newTab.waitForLoadState('domcontentloaded');
    return newTab;
  });
}

/** Returns all open tabs in the same browser context, oldest first. */
export function allTabs(page: Page): Page[] {
  return page.context().pages();
}
