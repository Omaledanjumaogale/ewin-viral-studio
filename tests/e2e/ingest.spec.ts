import { test, expect, type APIResponse, type Page } from '@playwright/test';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';
const SESSION_TOKEN = process.env.EWIN_SESSION_TOKEN ?? '';
const RUN_WHISPER = process.env.EWIN_WHISPER_TEST === '1';

async function signIn(page: Page) {
  await page.context().addCookies([
    {
      name: 'ewin_session',
      value: SESSION_TOKEN,
      url: BASE_URL,
      httpOnly: true,
      sameSite: 'Lax',
      secure: BASE_URL.startsWith('https:')
    }
  ]);
}

async function waitPastChallenge(page: Page) {
  for (let i = 0; i < 12; i++) {
    const text = await page.locator('body').innerText().catch(() => '');
    if (!/just a moment|verifying you are human/i.test(text)) return;
    await page.waitForTimeout(2000);
  }
}

/** Cloudflare can challenge the first POST on a fresh workers.dev host. Retry once after clearance. */
async function postWithChallengeRetry(page: Page, url: string, data: Record<string, unknown>): Promise<APIResponse> {
  let response = await page.request.post(url, { data });
  if (response.status() === 403) {
    await waitPastChallenge(page);
    await page.waitForTimeout(4000);
    response = await page.request.post(url, { data });
  }
  return response;
}

test.describe('ingest API authentication', () => {
  test('rejects URL ingest and transcription without a signed-in session', async ({ request }) => {
    const urlResponse = await request.post(`${BASE_URL}/api/ingest/url`, { data: { url: 'https://example.com/' } });
    expect(urlResponse.status()).toBe(401);
    expect((await urlResponse.json()).ok).toBe(false);

    const transcribeResponse = await request.post(`${BASE_URL}/api/ingest/transcribe`, {
      headers: { 'content-type': 'audio/wav' },
      data: Buffer.from('not audio')
    });
    expect(transcribeResponse.status()).toBe(401);
    expect((await transcribeResponse.json()).ok).toBe(false);
  });
});

test.describe('content ingest', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!SESSION_TOKEN, 'Set EWIN_SESSION_TOKEN to a valid ewin_session cookie to run authenticated ingest tests.');
    await signIn(page);
    await page.goto(`${BASE_URL}/studio`, { waitUntil: 'domcontentloaded' });
    await waitPastChallenge(page);
  });

  test('reads a web article into Markdown, script, assessment and hooks', async ({ page }) => {
    const response = await postWithChallengeRetry(page, '/api/ingest/url', { url: 'https://example.com/' });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.ok).toBe(true);
    expect(result.kind).toBe('article');
    expect(result.title).toContain('Example Domain');
    expect(result.markdown).toContain('Example Domain');
    expect(result.markdown).toContain('# ');
    expect(result.script.length).toBeGreaterThan(20);
    expect(result.assessment.words).toBeGreaterThan(5);
    expect(Array.isArray(result.hooks)).toBe(true);
    expect(result.hooks.length).toBeGreaterThan(0);
  });

  test('caption upload opens the studio reader and saves an edited re-analysis', async ({ page }) => {
    const captionFile = path.join(process.cwd(), 'tests/fixtures/sample-captions.srt');
    await page.setInputFiles('#src-file', captionFile);

    await expect(page.getByText('CONTENT READER & EDITOR')).toBeVisible({ timeout: 30000 });
    const reader = page.locator('body');
    await expect(reader).toContainText('Most creators lose viewers in the first three seconds.');
    await expect(reader).toContainText('Hooks (');

    await page.getByRole('tab', { name: /^Hooks \(/ }).click();
    await expect(reader).toContainText('keeps people watching');

    await page.getByRole('tab', { name: 'Markdown' }).click();
    await page.getByRole('button', { name: 'Save & re-analyse' }).click();
    await expect(reader).toContainText('Saved markdown and re-analysed');
  });

  test('Whisper upload transcribes real speech through the studio reader', async ({ page }) => {
    test.skip(!RUN_WHISPER, 'Set EWIN_WHISPER_TEST=1 to run the live Workers AI Whisper upload test (requires a deployed Worker).');
    const audioFile = path.join(process.cwd(), 'tests/fixtures/jfk-sample.wav');

    let uploadStatus = 0;
    let uploadBody: { ok?: boolean; model?: string; transcriptText?: string; segments?: unknown[]; hooks?: unknown[] } = {};
    for (let attempt = 0; attempt < 2; attempt++) {
      const [response] = await Promise.all([
        page.waitForResponse((res) => res.url().endsWith('/api/ingest/transcribe') && res.request().method() === 'POST', { timeout: 180000 }),
        page.setInputFiles('#src-file', audioFile)
      ]);
      uploadStatus = response.status();
      uploadBody = await response.json().catch(() => ({}));
      if (uploadStatus !== 403) break;
      await waitPastChallenge(page);
      await page.waitForTimeout(4000);
    }

    expect(uploadStatus).toBe(200);
    expect(uploadBody.ok).toBe(true);
    expect(uploadBody.model).toContain('whisper');
    expect((uploadBody.transcriptText ?? '').toLowerCase()).toContain('ask not what your country can do for you');
    expect((uploadBody.segments ?? []).length).toBeGreaterThan(0);
    expect((uploadBody.hooks ?? []).length).toBeGreaterThan(0);

    await expect(page.getByText('CONTENT READER & EDITOR')).toBeVisible({ timeout: 30000 });
    const reader = page.locator('body');
    await expect(reader).toContainText(/ask not what your country can do for you/i);
    await expect(reader).toContainText('whisper');
    await expect(reader).toContainText('Hooks (');
  });
});
