import { test, expect } from '@playwright/test';
import { lichessRecord } from '../fixtures/lichess-games.js';
import { importText, matePgn, openImport, openMoves, reviewed } from '../browser/helpers.js';

const button = (page, name) => page.getByRole('button', { name, exact: true });

test('offline: coach, a practice drill and a saved player report reopen without a search or provider request', async ({ page, context }) => {
  test.setTimeout(180000);
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('https://lichess.org/api/games/user/**', r => r.fulfill({ contentType: 'application/x-ndjson', body: JSON.stringify(lichessRecord()) + '\n' }));
  await page.addInitScript(() => {
    localStorage.setItem('linea-review-workers', '1');
    window.searches = 0;
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (value, ...rest) {
      if (typeof value === 'string' && value.startsWith('go ')) ++window.searches;
      return send.call(this, value, ...rest);
    };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await openImport(page); await button(page, 'Lichess').click();
  await page.fill('#provider-username', 'alice'); await button(page, 'Find recent games').click();
  await button(page, 'Analyze all (1)').click();
  await expect(page.locator('.batch-progress strong')).toHaveText('completed', { timeout: 90000 });
  const reportURL = page.url();
  await page.getByRole('link', { name: 'Linea chess analysis' }).first().click();
  await importText(page, matePgn); await reviewed(page); await openMoves(page);
  await button(page, 'Go to 2. g4, Blunder').click();
  await button(page, 'Show solution').click();
  const comment = page.locator('.coach-stage .gr-text[data-coach-level]');
  await expect(comment).not.toBeEmpty(); const before = await comment.innerText();
  await expect(button(page, 'Try this position again')).toBeVisible();
  await context.setOffline(true);
  page.on('request', r => { if (r.url().includes('/api/')) external.push(r.url()); });
  await page.reload(); await button(page, 'Show solution').click(); await expect(comment).toHaveText(before);
  await button(page, 'Practice').click(); await page.locator('.practice-item').filter({ hasText: 'g4' }).first().click();
  await button(page, 'Show the answer').click(); await expect(page.locator('.drill-line')).toBeVisible();
  expect(await page.evaluate(() => window.searches)).toBe(0);
  await page.goto(reportURL);
  await expect(page.locator('.batch-progress strong')).toHaveText('completed');
  await expect(page.locator('.report-game')).toContainText('Bob');
  expect(await page.evaluate(() => window.searches)).toBe(0);
  expect(external).toEqual([]); expect(errors).toEqual([]);
});
