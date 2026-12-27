import { test } from '@toolshop/fixtures';
import { expectNoA11yViolations } from '@core/a11y/a11y';

// Issues that already exist in the demo app. Listing them (with a reason or
// ticket link) keeps these tests useful: they still fail on anything NEW.
// In your own project, replace the reasons with real ticket links.
const HEADER_ISSUES = {
  'label-content-name-mismatch':
    'Language button shows "EN" but its accessible name is "Select language" (WCAG 2.5.3). Ticket: TOOLSHOP-A11Y-1',
};

test.describe('Accessibility (WCAG 2.2 A/AA) @a11y', () => {
  test('contact page has no new serious accessibility problems', async ({ page }) => {
    await page.goto('/contact');
    await page.getByTestId('first-name').waitFor();

    await expectNoA11yViolations(page, { knownIssues: HEADER_ISSUES });
  });

  test('home page has no new serious accessibility problems', async ({ homePage, page }) => {
    await homePage.open();

    await expectNoA11yViolations(page, {
      knownIssues: {
        ...HEADER_ISSUES,
        list: 'List markup inside the product filters is invalid. Ticket: TOOLSHOP-A11Y-2',
      },
    });
  });

  test('login page has no new serious accessibility problems', async ({ loginPage, page }) => {
    await loginPage.open();

    await expectNoA11yViolations(page, {
      knownIssues: {
        ...HEADER_ISSUES,
        'button-name': 'An icon button on the login form has no accessible name. Ticket: TOOLSHOP-A11Y-3',
      },
    });
  });
});
