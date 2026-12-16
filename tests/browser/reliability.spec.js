import { test, expect } from './fixtures.js';

// Stage 9: what a reload keeps, in the redesigned interface and with the shipped
// engine. The older restore tests in tests/product assert controls that the
// redesign removed; this one follows the flow a user has today.
const study = (event, fen, moves) => `[Event "${event}"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "${fen}"]\n[Result "*"]\n\n${moves} *`;
const LOOSE = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40', GAME = '40. h4 Rxd4 41. Kg2 Rd2';
const card = page => page.locator('.guided-review .coach-stage .commentary-box');
const stored = page => page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const request = indexedDB.open('linea-library'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  try { return await new Promise((resolve, reject) => { const request = db.transaction('reviews').objectStore('reviews').getAll(); request.onsuccess = () => resolve(request.result.map(row => ({ id: row.snapshot.generation.id, status: row.snapshot.generation.status, done: row.snapshot.done, created: row.snapshot.generation.createdAt, completed: row.snapshot.generation.completedAt, labels: Object.values(row.snapshot.records).map(record => record.type).join(' ') }))); request.onerror = () => reject(request.error); }); }
  finally { db.close(); }
});
const countWorkers = () => { const Native = window.Worker; window.__workers = 0; window.Worker = class extends Native { constructor(...rest) { super(...rest); window.__workers++; } }; };

test('a finished review comes back after a reload: same move, same coaching, no engine started', async ({ page }) => {
  await page.addInitScript(countWorkers);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click();
  await dialog.locator('#import-text').fill(study('Restore', LOOSE, GAME));
  await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w');
  await dialog.getByRole('button', { name: 'Load game', exact: true }).click();
  await expect.poll(async () => (await stored(page))[0]?.status, { timeout: 45000 }).toBe('completed');
  expect(await page.evaluate(() => window.__workers)).toBe(1);
  await page.getByRole('button', { name: 'Start Game Review', exact: true }).click();
  // The second move of the fragment, so the restored place is not simply the start.
  await page.getByRole('button', { name: /^Go to 40… Rxd4/ }).click();
  await expect(card(page).locator('h3')).toBeVisible();
  const before = { heading: await card(page).locator('h3').innerText(), text: await card(page).locator('.gr-text').first().innerText(), url: page.url(), review: await stored(page) };
  expect(before.url).toMatch(/ply=2&view=guided/);

  await page.reload();
  await expect(page.getByRole('gridcell')).toHaveCount(64);
  await expect(card(page).locator('h3')).toHaveText(before.heading);
  await expect(card(page).locator('.gr-text').first()).toHaveText(before.text);
  expect(page.url()).toBe(before.url);
  await expect(page.getByRole('button', { name: /^Go to 40… Rxd4/ })).toHaveAttribute('aria-current', 'step');
  // Nothing was searched again: no worker, and the saved review is the one from before.
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__workers)).toBe(0);
  expect(await stored(page)).toEqual(before.review);
  // The other moves kept their labels too.
  await expect(page.getByRole('button', { name: /^Go to 40\. h4, (Mistake|Blunder)/ })).toBeVisible();
});
