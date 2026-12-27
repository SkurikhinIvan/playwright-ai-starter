/**
 * Browser dialogs: alert(), confirm(), prompt() and "Leave site?" (beforeunload).
 *
 * By default Playwright dismisses dialogs automatically. These helpers let a test
 * choose the answer and check the message:
 *
 *   const message = await acceptDialog(page, () => deleteButton.click());
 *   expect(message).toBe('Delete this booking?');
 *
 *   await acceptDialog(page, () => renameButton.click(), { promptText: 'New name' });
 */
import type { Dialog, Page } from '@playwright/test';
import { step } from '../utils/step';

export interface DialogResult {
  message: string;
  type: ReturnType<Dialog['type']>;
}

async function handleNextDialog(
  page: Page,
  action: () => Promise<unknown>,
  answer: 'accept' | 'dismiss',
  promptText?: string,
): Promise<DialogResult> {
  return step(`${answer === 'accept' ? 'Accept' : 'Dismiss'} the next browser dialog`, async () => {
    const dialogPromise = page.waitForEvent('dialog');
    // Don't await the action yet: a dialog blocks the page until it is answered.
    const actionPromise = action();
    const dialog = await dialogPromise;
    const result = { message: dialog.message(), type: dialog.type() };
    if (answer === 'accept') await dialog.accept(promptText);
    else await dialog.dismiss();
    await actionPromise;
    return result;
  });
}

/** Clicks OK on the next dialog and returns its message. Pass `promptText` for prompt(). */
export async function acceptDialog(
  page: Page,
  action: () => Promise<unknown>,
  options: { promptText?: string } = {},
): Promise<string> {
  return (await handleNextDialog(page, action, 'accept', options.promptText)).message;
}

/** Clicks Cancel on the next dialog and returns its message. */
export async function dismissDialog(page: Page, action: () => Promise<unknown>): Promise<string> {
  return (await handleNextDialog(page, action, 'dismiss')).message;
}
