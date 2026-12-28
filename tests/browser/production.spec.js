import { test, expect } from './fixtures.js';
import { collectErrors, counter, importText, originalPgn, shortPgn, square, start, advancedReview, closeTools } from './helpers.js';

test('compiled production bundle loads with its real Stockfish worker and working board controls', async ({ page, baseURL }) => {
  const errors = collectErrors(page), missing = [];
  page.on('response', response => { if (response.url().startsWith(`${baseURL}/`) && response.status() >= 400) missing.push({ url: response.url(), status: response.status() }); });
  await start(page, { pause: false }); await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  await page.getByRole('button', { name: 'Pause position analysis', exact: true }).click(); await closeTools(page); await importText(page, shortPgn);
  await expect(page.getByRole('button', { name: 'First position (Home)' })).toBeDisabled();
  await square(page, 'd2').click(); await square(page, 'd4').click(); await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toBeVisible();
  expect(await originalPgn(page)).toBe(shortPgn);
  await page.getByRole('button', { name: 'Return to game', exact: true }).click(); await expect(counter(page)).toHaveText('0');
  await page.getByRole('button', { name: 'Next move (Right arrow)', exact: true }).click(); await expect(counter(page)).toHaveText('1');
  await page.getByRole('button', { name: 'Flip board (F)', exact: true }).click(); await expect(page.locator('.square').first()).toHaveAttribute('data-square', 'h1');
  expect(errors).toEqual([]); expect(missing).toEqual([]);
});

test('compiled mobile layout is square, navigable and free of horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await start(page);
  const tabs = page.getByRole('navigation', { name: 'Analysis workspace views' });
  await tabs.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(page.locator('.review-panel')).toBeVisible();
  await advancedReview(page); await expect(page.locator('.engine-card')).toBeVisible(); await closeTools(page);
  await page.getByRole('navigation', { name: 'Analysis workspace views' }).getByRole('button', { name: 'Board', exact: true }).click();
  const dimensions = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth, rect: document.querySelector('.chessboard').getBoundingClientRect().toJSON() }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport); expect(Math.abs(dimensions.rect.width - dimensions.rect.height)).toBeLessThan(1);
  await page.screenshot({ path: 'artifacts/screenshots/production-mobile.png', fullPage: true });
});
