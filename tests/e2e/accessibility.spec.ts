import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y } from '@axe-core/playwright';

test('studio page basic accessibility', async ({ page }) => {
  await page.goto('http://localhost:5173/studio');
  await injectAxe(page);
  // run axe on the main studio root
  const results = await checkA11y(page, '#studio');
  // expecting no violations
  expect(results.violations).toHaveLength(0);
  // optional: log any violations for debugging
  if (results.violations.length > 0) {
    console.error('Accessibility violations:', results.violations);
  }
});