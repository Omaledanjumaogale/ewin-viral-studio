import type { Page } from '@playwright/test';

export const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';
export const SESSION_TOKEN = process.env.EWIN_SESSION_TOKEN ?? '';

/** Add the Convex session cookie so gated studio pages load during E2E checks. */
export async function signIn(page: Page) {
  if (!SESSION_TOKEN) return;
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
