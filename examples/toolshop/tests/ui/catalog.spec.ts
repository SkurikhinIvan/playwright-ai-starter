import { test, expect } from '@toolshop/fixtures';

test.describe('Product catalog', () => {
  test('home page lists products @smoke', async ({ homePage }) => {
    await homePage.open();

    await expect(homePage.productCards).not.toHaveCount(0);
    await expect(homePage.productNames.first(), 'every card should show a product name').not.toBeEmpty();
  });

  test('search shows only matching products @smoke', async ({ homePage }) => {
    await homePage.open();
    await homePage.search('pliers');

    // expect.poll retries until the result grid has refreshed, instead of a fixed wait.
    await expect
      .poll(
        async () => {
          const names = await homePage.productNames.allInnerTexts();
          return names.length > 0 && names.every((n) => n.toLowerCase().includes('pliers'));
        },
        { message: 'every result should contain "pliers"' },
      )
      .toBe(true);
  });

  test('main menu has the expected structure @desktop', async ({ homePage }) => {
    await homePage.open();

    // ARIA snapshot: checks the menu's roles and labels, not its CSS.
    // It survives styling changes and only fails if the structure really changes.
    await expect(homePage.header.mainMenu).toMatchAriaSnapshot(`
      - menubar "Main menu":
        - menuitem "Home":
          - link "Home"
        - menuitem "Categories":
          - button "Categories"
        - menuitem "Contact":
          - link "Contact"
        - menuitem "Sign in":
          - link "Sign in"
    `);
  });
});
