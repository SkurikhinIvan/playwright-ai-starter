/**
 * Starter checks for YOUR site. They work on any website once BASE_URL is set,
 * so they tell you the framework is connected before you write anything.
 *
 * Run: npm test   (after "npm run setup")
 */
import { test, expect } from '@app/fixtures';
import { expectNoA11yViolations } from '@core/a11y/a11y';

test.describe('Starter checks', () => {
  test('home page loads @smoke', async ({ page, env }) => {
    const response = await page.goto(env.START_PATH);

    expect(response?.status(), 'home page should not return an error').toBeLessThan(400);
    await expect(page).toHaveTitle(/.+/);
    await expect(page.locator('body')).toBeVisible();
  });

  test('home page has no critical accessibility problems @a11y', async ({ page, env }) => {
    await page.goto(env.START_PATH);

    await expectNoA11yViolations(page, { failOn: 'critical' });
  });
});
