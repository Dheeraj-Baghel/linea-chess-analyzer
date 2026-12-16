import { test, expect } from '@playwright/test';

// Stage 9: the production build with its service worker, used without a network.
// A reviewed game is reopened offline, and an exercise is then solved offline,
// which needs the engine from the offline cache.
const study = (event, fen, moves) => `[Event "${event}"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "${fen}"]\n[Result "*"]\n\n${moves} *`;
const LOOSE = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40', GAME = '40. h4 Rxd4 41. Kg2 Rd2';
const card = page => page.locator('.guided-review .coach-stage .commentary-box');
const square = (page, name) => page.locator(`[data-square="${name}"]`);
const reviewStatus = page => page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const request = indexedDB.open('linea-library'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  try { return await new Promise((resolve, reject) => { const request = db.transaction('reviews').objectStore('reviews').getAll(); request.onsuccess = () => resolve(request.result[0]?.snapshot?.generation.status || null); request.onerror = () => reject(request.error); }); }
  finally { db.close(); }
});

test('a reviewed game reopens offline and an exercise is solved offline with the cached engine', async ({ page, context }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.addInitScript(() => { const Native = window.Worker; window.__workers = 0; window.Worker = class extends Native { constructor(...rest) { super(...rest); window.__workers++; } }; });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click();
  await dialog.locator('#import-text').fill(study('Offline', LOOSE, GAME));
  await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w');
  await dialog.getByRole('button', { name: 'Load game', exact: true }).click();
  await expect.poll(() => reviewStatus(page), { timeout: 45000 }).toBe('completed');
  await page.getByRole('button', { name: 'Start Game Review', exact: true }).click();
  await expect(card(page).locator('h3')).toHaveText(/^h4 is a (mistake|blunder)$/);
  const heading = await card(page).locator('h3').innerText(), text = await card(page).locator('.gr-text').first().innerText();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('gridcell')).toHaveCount(64);
  await expect(card(page).locator('h3')).toHaveText(heading);
  await expect(card(page).locator('.gr-text').first()).toHaveText(text);
  expect(await page.evaluate(() => window.__workers)).toBe(0);

  // The exercise: the knight steps away from the rook. Judging the attempt needs a live search.
  await page.getByRole('button', { name: 'Try this position again' }).click();
  const retry = page.getByRole('region', { name: 'Try this position again' });
  await expect(retry.locator('h3')).toHaveText('Your move');
  await square(page, 'd4').click(); await square(page, 'f3').click();
  await expect(retry).toHaveAttribute('data-retry-status', /^(solved|sound)$/, { timeout: 30000 });
  expect(await page.evaluate(() => window.__workers)).toBe(1);
});
