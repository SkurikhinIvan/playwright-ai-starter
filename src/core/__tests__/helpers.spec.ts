/**
 * Framework self-tests for src/core/helpers.
 * They use tiny local pages (page.setContent), so they never depend on a website.
 * Run: npm run test:framework
 */
import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import {
  acceptDialog,
  clickIfVisible,
  dismissDialog,
  downloadFile,
  isHiddenWithin,
  isVisibleWithin,
  openNewTab,
  uploadFileContent,
  uploadFiles,
} from '@core/helpers';

test.describe('wait-for helpers', () => {
  test('isVisibleWithin waits for an element that appears late', async ({ page }) => {
    await page.setContent(`<script>setTimeout(() => document.body.innerHTML = '<p id="late">Here</p>', 500)</script>`);
    expect(await isVisibleWithin(page.locator('#late'), 3_000)).toBe(true);
  });

  test('isVisibleWithin returns false instead of failing', async ({ page }) => {
    await page.setContent('<p>Nothing to see</p>');
    expect(await isVisibleWithin(page.locator('#missing'), 300)).toBe(false);
  });

  test('isHiddenWithin and clickIfVisible handle an optional banner', async ({ page }) => {
    await page.setContent(
      `<div id="banner">Cookies <button onclick="this.parentElement.remove()">Accept</button></div>`,
    );
    expect(await clickIfVisible(page.getByRole('button', { name: 'Accept' }))).toBe(true);
    expect(await isHiddenWithin(page.locator('#banner'))).toBe(true);
    expect(await clickIfVisible(page.getByRole('button', { name: 'Accept' }), 300)).toBe(false);
  });
});

test.describe('tab helpers', () => {
  test('openNewTab returns the tab a click opens', async ({ page }) => {
    await page.setContent(
      `<button onclick="const w = window.open('about:blank'); w.document.write('<title>Second</title><h1>Second tab</h1>')">Open</button>`,
    );
    const tab = await openNewTab(page, () => page.getByRole('button', { name: 'Open' }).click());
    await expect(tab.getByRole('heading')).toHaveText('Second tab');
    expect(page.context().pages()).toHaveLength(2);
  });
});

test.describe('dialog helpers', () => {
  const html = `
    <button onclick="document.getElementById('out').textContent = confirm('Delete booking?') ? 'deleted' : 'kept'">Delete</button>
    <button onclick="document.getElementById('out').textContent = prompt('New name?') ?? 'none'">Rename</button>
    <p id="out"></p>`;

  test('acceptDialog clicks OK and returns the message', async ({ page }) => {
    await page.setContent(html);
    const message = await acceptDialog(page, () => page.getByRole('button', { name: 'Delete' }).click());
    expect(message).toBe('Delete booking?');
    await expect(page.locator('#out')).toHaveText('deleted');
  });

  test('dismissDialog clicks Cancel', async ({ page }) => {
    await page.setContent(html);
    await dismissDialog(page, () => page.getByRole('button', { name: 'Delete' }).click());
    await expect(page.locator('#out')).toHaveText('kept');
  });

  test('acceptDialog types into a prompt', async ({ page }) => {
    await page.setContent(html);
    await acceptDialog(page, () => page.getByRole('button', { name: 'Rename' }).click(), { promptText: 'Sea View' });
    await expect(page.locator('#out')).toHaveText('Sea View');
  });
});

test.describe('file helpers', () => {
  test('downloadFile saves the file and returns its details', async ({ page }) => {
    await page.setContent(`<a href="data:text/plain,hello%20world" download="report.txt">Download report</a>`);
    const file = await downloadFile(page, () => page.getByRole('link', { name: 'Download report' }).click());
    expect(file.name).toBe('report.txt');
    expect(fs.readFileSync(file.path, 'utf8')).toBe('hello world');
  });

  test('uploadFileContent and uploadFiles attach files to an input', async ({ page }) => {
    await page.setContent(`<label>Attachment <input type="file" multiple></label>`);
    const input = page.getByLabel('Attachment');

    await uploadFileContent(input, 'notes.txt', 'Hello');
    expect(await input.evaluate((el: HTMLInputElement) => el.files![0].name)).toBe('notes.txt');

    await uploadFiles(input, ['package.json', 'tsconfig.json']);
    expect(await input.evaluate((el: HTMLInputElement) => Array.from(el.files!).map((f) => f.name))).toEqual([
      'package.json',
      'tsconfig.json',
    ]);
  });
});
