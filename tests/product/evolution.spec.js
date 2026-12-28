import { test, expect } from '../browser/fixtures.js';
import { openImport, openMoves, showReview } from '../browser/helpers.js';
import fs from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

const pgn = '[Event "Product review fixture"]\n[White "Alice"]\n[Black "Bob"]\n[WhiteElo "1500"]\n[BlackElo "1600"]\n\n1. f3 e5 2. g4 Qh4# 0-1';
const output = 'artifacts/testing/product-evolution/final';
async function providerFixture(page) {
  const calls = [];
  await page.route('https://api.chess.com/pub/player/alice/games/**', async route => {
    const url = route.request().url(); calls.push(url);
    if (url.endsWith('/archives')) return route.fulfill({ json: { archives: ['https://api.chess.com/pub/player/alice/games/2026/09', 'https://api.chess.com/pub/player/alice/games/2026/10'] } });
    const count = url.endsWith('/10') ? 2 : 34;
    const games = Array.from({ length: count }, (_, index) => {
      const id = url.endsWith('/10') ? 1000 - index : 900 - index, black = index % 2 === 1;
      return { rules: 'chess', url: `https://www.chess.com/game/live/${id}`, pgn: black ? pgn.replace('[White "Alice"]', '[White "Bob"]').replace('[Black "Bob"]', '[Black "Alice"]') : pgn, white: { username: black ? 'Bob' : 'Alice', rating: 1500, result: 'checkmated' }, black: { username: black ? 'Alice' : 'Bob', rating: 1600, result: 'win' }, end_time: 1792000000 + id, time_class: index % 3 === 0 ? 'rapid' : 'blitz', time_control: '180', rated: true };
    });
    return route.fulfill({ json: { games } });
  });
  return calls;
}
test.beforeEach(async () => { await fs.mkdir(output, { recursive: true }); });

test('public browser crosses months, browses 30, selects at most ten and opens one game; no engine runs before that', async ({ page }) => {
  const workers = []; page.on('worker', worker => workers.push(worker.url()));
  const calls = await providerFixture(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  await openImport(page); await page.getByLabel('Chess.com username').fill('Alice'); await page.getByRole('button', { name: 'Find recent games', exact: true }).click();
  await expect(page.locator('.game-browser-row')).toHaveCount(10); expect(calls.filter(url => !url.endsWith('/archives'))).toHaveLength(2);
  await page.getByRole('button', { name: 'Load more · up to 30', exact: true }).click(); await expect(page.locator('.game-browser-row')).toHaveCount(20);
  await page.getByRole('button', { name: 'Load more · up to 30', exact: true }).click(); await expect(page.locator('.game-browser-row')).toHaveCount(30);
  const checkboxes = page.locator('.game-check input'); await checkboxes.nth(0).check(); await checkboxes.nth(1).check();
  await expect(page.getByText('2 of 10 games selected.')).toBeVisible();
  for (let index = 2; index < 11; index++) await checkboxes.nth(index).click();
  await expect(page.locator('.game-check input:checked')).toHaveCount(10);
  await expect(page.getByRole('alert')).toContainText('at most 10 games');
  await page.screenshot({ path: `${output}/games-browser.png`, fullPage: true });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations).toEqual([]);
  }
  // The second row is a game Alice played as Black: it opens from her side and is reviewed at once (Phase 8, as in the live app).
  expect(workers).toEqual([]); // Browsing and selecting games starts nothing.
  await page.locator('.open-game').nth(1).click(); await expect(page.locator('.square').first()).toHaveAttribute('data-square', 'h1');
  await expect(page.locator('.review-status')).toContainText(/\/4|Checking|Reviewed/); await showReview(page); await openMoves(page); await expect(page.locator('.move-entry')).toHaveCount(4);
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await expect(page.locator('.game-browser-row')).toHaveCount(30); await expect(page.locator('.game-check input:checked')).toHaveCount(10);
});

test('provider browsing selection is restored from IndexedDB after reload without another history request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const calls = await providerFixture(page); await page.goto('/');
  await openImport(page); await page.getByLabel('Chess.com username').fill('Alice'); await page.getByRole('button', { name: 'Find recent games', exact: true }).click();
  await expect(page.locator('.game-browser-row')).toHaveCount(10); await page.locator('.game-check input').first().check();
  await expect(page.getByText('1 of 10 games selected.')).toBeVisible();
  await page.reload(); await expect(page.locator('.game-browser-row')).toHaveCount(10); await expect(page.locator('.game-check input').first()).toBeChecked(); expect(calls).toHaveLength(3);
});
