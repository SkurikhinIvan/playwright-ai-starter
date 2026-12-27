import { test, expect } from '@toolshop/fixtures';

// @mobile tests run only on phone and tablet projects (see src/core/config/projects.ts).
test.describe('Mobile navigation @mobile', () => {
  test('menu is collapsed behind a hamburger button and opens on tap', async ({ homePage }) => {
    await homePage.open();
    const { header } = homePage;

    await expect(header.menuToggle, 'phones should show the hamburger button').toBeVisible();
    await expect(header.mainMenu, 'menu links should be hidden until tapped').toBeHidden();

    await header.menuToggle.tap();

    await expect(header.mainMenu).toBeVisible();
    await expect(header.mainMenu.getByRole('link', { name: 'Contact' })).toBeVisible();
  });

  test('product grid fits the screen without horizontal scrolling', async ({ page, homePage }) => {
    await homePage.open();

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const viewportWidth = page.viewportSize()!.width;
    expect(scrollWidth, 'page should not be wider than the screen').toBeLessThanOrEqual(viewportWidth);
  });
});
