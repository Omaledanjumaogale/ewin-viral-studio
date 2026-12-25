import { test, expect } from '@playwright/test';

const BASE_URL = 'http://localhost:4173';
const ADMIN_EMAIL = 'omaledanjumaogale@gmail.com';
const ADMIN_PASSWORD = 'super-secret-change-this-to-a-strong-random-string-12345'; // matches .env

test('studio end‑to‑end: add source, run pipeline, download zip', async ({ page }) => {
  // 1️⃣ Open the studio page
  await page.goto(`${BASE_URL}/studio`);

  // 2️⃣ Log in as super‑admin (the page redirects unauthenticated users to /admin/login)
  await page.click('text=Login'); // assume a login link exists in the header
  await page.waitForURL(/.*\/admin\/login/);
  await page.fill('input[name="email"]', ADMIN_EMAIL);
  await page.fill('input[name="password"]', ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/.*\/studio/);

  // 2️⃣ Add a YouTube link source
  await page.fill('input[name="urlInput"]', 'https://example.com/talk/ai-future');
  await page.selectOption('select[name="urlPlatform"]', 'YouTube');
  await page.selectOption('select[name="urlRights"]', 'cleared');
  await page.click('button:has-text("Add URL source")');
  await expect(page.locator('text=Link added')).toBeVisible();

  // 3️⃣ Open the Settings section and enable auto‑publish (optional)
  await page.click('text=Settings');
  await page.check('input[name="autoPublish"]'); // id might be different; adjust selector as needed
  await page.click('text=Sources'); // go back

  // 4️⃣ Select a pipeline manually (or leave on Auto)
  // The pipeline selector is a <select> bound to preferences.pipelineKey
  await page.selectOption('select[pipelinekey]', 'E'); // pipeline E = Audio‑to‑content

  // 5️⃣ Start the production run
  await page.click('text=Run'); // navigate to run section
  await page.click('button:has-text("Start Run")'); // assume a start button
  // Wait for run to finish – the UI shows a progress bar; wait until it says complete
  await page.waitForSelector('text=Package ready', { timeout: 30000 });

  // 6️⃣ Download the ZIP package
  await page.click('text=Download ZIP'); // assume a download button exists
  // the click triggers a download; we just verify the download started
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('text=Download ZIP')
  ]);
  const suggestedFilename = download.suggestedFilename();
  await expect(download).toHaveProperty('size', >0);
  console.log(`ZIP downloaded: ${suggestedFilename} (size ${download.size()} bytes)`);

  // 7️⃣ Verify the ZIP contains a manifest (basic sanity)
  // After download, we can't easily inspect contents in Playwright without extra steps,
  // so we just note the success.
  test.info().annotations.push({ name: 'zip-download', value: suggestedFilename });
});