// ESLint: catches common automation mistakes before they reach CI.
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  { ignores: ['node_modules', 'reports', '.auth', 'playwright-report', 'test-results', 'tools', 'showcase'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      // A missing "await" is the #1 cause of flaky Playwright tests.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-non-null-assertion': 'off',
      'no-empty-pattern': 'off', // Playwright fixtures use `async ({}, use) => ...`
      complexity: ['warn', 12], // long branching functions are hard to maintain
      'no-console': 'off',
    },
  },
  {
    // Setup scripts are long step-by-step checklists on purpose.
    files: ['scripts/**/*.ts'],
    rules: { complexity: 'off' },
  },
  {
    files: ['examples/**/tests/**/*.ts', 'tests/**/*.ts', 'src/core/__tests__/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error', // no fixed sleeps
      'playwright/no-page-pause': 'error', // leftover debugging
      'playwright/no-element-handle': 'error', // use locators, not element handles
      'playwright/no-eval': 'error', // use locator.evaluate, not page.$eval
      'playwright/prefer-to-have-length': 'error',
      'playwright/prefer-to-be': 'error',
      'playwright/no-useless-await': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/prefer-web-first-assertions': 'error',
      'playwright/no-conditional-in-test': 'warn',
      // test.skip(!env.USER_PASSWORD, 'why') is fine; an unconditional test.skip() hides a test
      'playwright/no-skipped-test': ['warn', { allowConditional: true }],
      'playwright/expect-expect': ['warn', { assertFunctionNames: ['expectNoA11yViolations', 'removeTestAccount'] }],
    },
  },
);
