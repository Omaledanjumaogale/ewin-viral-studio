import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BASE_URL, SESSION_TOKEN, signIn } from './session';

test('studio page basic accessibility', async ({ page }) => {
  test.skip(!SESSION_TOKEN, 'Set EWIN_SESSION_TOKEN to run the authenticated studio accessibility test.');
  await signIn(page);
  await page.goto(`${BASE_URL}/studio`);
  const results = await new AxeBuilder({ page }).include('main').analyze();
  expect(results.violations).toEqual([]);
});
