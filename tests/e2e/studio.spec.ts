import { test, expect } from '@playwright/test';
import { BASE_URL, SESSION_TOKEN, signIn } from './session';

test('studio end-to-end: add source, run pipeline, download zip', async ({ page }) => {
  test.skip(!SESSION_TOKEN, 'Set EWIN_SESSION_TOKEN to run the authenticated studio pipeline test.');
  await signIn(page);

  // 1. Open the studio page.
  await page.goto(`${BASE_URL}/studio`);

  // 2. Add a permitted link source.
  await page.fill('#src-url', 'https://example.com/talk/ai-future');
  await page.selectOption('#src-platform', 'YouTube');
  await page.selectOption('#src-url-rights', 'cleared');
  await page.click('button:has-text("Add link")');
  await expect(page.locator('text=Link added')).toBeVisible();

  // 3. Select pipeline E (Audio-to-content) manually.
  await page.selectOption('select[aria-label="Select pipeline"]', 'E');

  // 4. Start the production run.
  await page.click('button:has-text("Run automated production")');
  await page.waitForSelector('text=Package ready', { timeout: 30000 });

  // 5. Download the ZIP package.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download complete package")')
  ]);
  const suggestedFilename = download.suggestedFilename();
  await expect(download).toBeTruthy();
  expect(suggestedFilename).toMatch(/\.zip$/i);

  test.info().annotations.push({ name: 'zip-download', value: suggestedFilename });
});
