/**
 * Downloads and uploads.
 *
 *   const file = await downloadFile(page, () => page.getByRole('link', { name: 'Invoice' }).click());
 *   expect(file.name).toMatch(/invoice-\d+\.pdf/);
 *
 *   await uploadFiles(page.getByLabel('Attachment'), 'test-data/files/receipt.pdf');
 *   await uploadFileContent(page.getByLabel('Attachment'), 'notes.txt', 'Hello');
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, type Locator, type Page } from '@playwright/test';
import { step } from '../utils/step';

export interface DownloadedFile {
  /** File name the site suggested, e.g. "invoice-123.pdf". */
  name: string;
  /** Where the file was saved (inside this test's output folder). */
  path: string;
  /** File size in bytes. */
  size: number;
}

/** Runs `action` (e.g. a click), saves the downloaded file and returns its details. */
export async function downloadFile(
  page: Page,
  action: () => Promise<unknown>,
  timeout = 15_000,
): Promise<DownloadedFile> {
  return step('Download a file', async () => {
    const [download] = await Promise.all([page.waitForEvent('download', { timeout }), action()]);
    const name = download.suggestedFilename();
    const target = test.info().outputPath('downloads', name);
    await download.saveAs(target);
    const failure = await download.failure();
    if (failure) throw new Error(`Download of "${name}" failed: ${failure}`);
    return { name, path: target, size: fs.statSync(target).size };
  });
}

/** Uploads one or more files from disk. Paths are relative to the project folder. */
export async function uploadFiles(input: Locator, files: string | string[]): Promise<void> {
  const list = (Array.isArray(files) ? files : [files]).map((f) => path.resolve(f));
  for (const file of list) {
    if (!fs.existsSync(file)) throw new Error(`File to upload not found: ${file}`);
  }
  await step(`Upload ${list.map((f) => path.basename(f)).join(', ')}`, () => input.setInputFiles(list));
}

/** Uploads a file made on the fly, so tests don't need a file on disk. */
export async function uploadFileContent(
  input: Locator,
  name: string,
  content: string | Buffer,
  mimeType = 'text/plain',
): Promise<void> {
  const buffer = typeof content === 'string' ? Buffer.from(content) : content;
  await step(`Upload ${name}`, () => input.setInputFiles({ name, mimeType, buffer }));
}
