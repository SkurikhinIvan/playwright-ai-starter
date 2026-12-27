import { test } from '@playwright/test';

/**
 * Wraps an action in a named report step, so HTML and Allure reports read like
 * plain English: "Search for 'pliers'", "Add product to cart", and so on.
 *
 * `box: true` makes errors point at the line in the test that called the step,
 * not at framework code, which keeps failures easy to find.
 */
export function step<T>(title: string, body: () => Promise<T>): Promise<T> {
  return test.step(title, body, { box: true });
}
