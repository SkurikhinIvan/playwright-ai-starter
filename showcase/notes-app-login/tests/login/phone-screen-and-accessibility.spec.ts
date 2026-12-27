// spec: specs/login.plan.md
// seed: tests/seed.spec.ts
import { test, expect } from '@app/fixtures';
import { buildPassword } from '@app/data/password.factory';
import { expectNoA11yViolations } from '@core/a11y/a11y';
import { buildMadeUpCredentials } from '@core/data/credentials';

// Where each possible bug has been seen. Other projects are expected to pass, or were never run.
const PHONE_PROJECTS = ['mobile-chrome', 'mobile-safari']; // the tablet screen is wide enough
const A11Y_PROJECTS = [
  'desktop-chrome',
  'desktop-firefox',
  'desktop-safari',
  'mobile-chrome',
  'mobile-safari',
  'tablet',
];

test.describe('Phone screen and accessibility', () => {
  test(
    'the login form fits a phone screen without sideways scrolling @regression @mobile',
    {
      annotation: [
        { type: 'scenario', description: '5.1' },
        {
          type: 'possible bug',
          description: 'on phone screens the page is 502 px wide, so the form is cut off on the right',
        },
      ],
    },
    async ({ loginPage, page }) => {
      test.fail(
        PHONE_PROJECTS.includes(test.info().project.name),
        'Possible bug: the login page is wider than a phone screen',
      );

      // 1. Open the login page on a phone or tablet
      await loginPage.open();

      // The device's own width. The browser's inner width can't be used: it grows with a too-wide page.
      const screenWidth = page.viewportSize()?.width ?? 0;

      // Possible bug: the plan expects "content no wider than the screen", the app shows 502 px of
      // content on a phone, because the site's #core wrapper has "min-width: 500px".

      expect
        .soft(await loginPage.contentWidth(), 'the page content should be no wider than the screen')
        .toBeLessThanOrEqual(screenWidth);

      const formElements = [
        { name: 'Email address field', locator: loginPage.emailInput },
        { name: 'Password field', locator: loginPage.passwordInput },
        { name: 'Login button', locator: loginPage.loginButton },
        { name: 'Forgot password link', locator: loginPage.forgotPasswordLink },
      ];
      for (const { name, locator } of formElements) {
        await expect(locator).toBeVisible();
        const box = await locator.boundingBox();
        expect.soft(box?.x, `the ${name} should not start left of the screen`).toBeGreaterThanOrEqual(0);
        expect
          .soft((box?.x ?? Infinity) + (box?.width ?? 0), `the ${name} should end within the screen width`)
          .toBeLessThanOrEqual(screenWidth);
      }
    },
  );

  test(
    'the login page has no serious accessibility problems @regression @a11y',
    {
      annotation: [
        { type: 'scenario', description: '5.2' },
        { type: 'possible bug', description: 'low colour contrast, and the Practice logo link is announced as SUT' },
      ],
    },
    async ({ loginPage, page }) => {
      test.fail(
        A11Y_PROJECTS.includes(test.info().project.name),
        'Possible bug: the login page has serious accessibility problems',
      );

      // 1. Open the login page
      await loginPage.open();

      // Possible bug: the plan expects "no serious or critical problems", the app shows low colour
      // contrast (3 elements) and a logo link announced as "SUT".
      // 2. Run the automated accessibility check (WCAG A and AA) on the whole page
      await expectNoA11yViolations(page);
    },
  );

  test(
    'the close button of the error message has a name that screen readers can announce @regression @a11y',
    {
      annotation: [
        { type: 'scenario', description: '5.3' },
        { type: 'possible bug', description: 'the close button of the error message has no accessible name' },
      ],
    },
    async ({ loginPage }) => {
      test.fail(
        A11Y_PROJECTS.includes(test.info().project.name),
        'Possible bug: the close button of the error message has no accessible name',
      );

      const nobody = buildMadeUpCredentials();

      // 1. Open the login page
      await loginPage.open();

      // 2. Log in with a made-up email and password
      await loginPage.logIn(nobody.email, buildPassword(10));
      await expect(loginPage.errorMessage, 'the login should be refused').toHaveText(
        'Incorrect email address or password',
      );

      // 3. Inspect the close (x) button on the message
      // Possible bug: the plan expects "a non-empty accessible name", the app shows an empty one.
      await expect(loginPage.closeErrorButton).toBeVisible();
      await expect(
        loginPage.closeErrorButton,
        'the close button should have a name that screen readers can announce',
      ).toHaveAccessibleName(/\S/);
    },
  );
});
