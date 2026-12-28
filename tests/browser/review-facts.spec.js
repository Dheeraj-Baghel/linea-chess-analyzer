import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { chart, clickMove, importText, matePgn, openMoves, reviewed, scanned, shortDeepCheck, showReview } from './helpers.js';

test.beforeEach(({ page }) => shortDeepCheck(page));

// The development panel, with the real engine, the real worker and real threat searches.
const facts = page => page.getByRole('region', { name: 'Move facts (development)' });
const real = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '182588901895').pgn;
async function open(page, pgn) { await page.goto('/sample'); await page.evaluate(() => localStorage.setItem('linea.facts', '1')); await importText(page, pgn); await showReview(page); await scanned(page); await reviewed(page); await openMoves(page); await page.keyboard.press('Home'); }

test('facts of the current move, and none for a variation; the record can be exported', async ({ page }) => {
  await open(page, matePgn); await expect(facts(page)).toContainText('No move yet');
  await page.locator('.move-entry').nth(2).click(); // 2. g4 allows mate in one.
  await expect(facts(page)).toContainText('What went wrong: proven'); await expect(facts(page)).toContainText('allows-mate'); await expect(facts(page)).toContainText('Punishment: proven'); await expect(facts(page)).toContainText('Qh4#'); await expect(facts(page)).toContainText('Better move: proven');
  const [file] = await Promise.all([page.waitForEvent('download'), facts(page).getByRole('button', { name: 'Export JSON' }).click()]); expect(JSON.parse(readFileSync(await file.path(), 'utf8'))).toMatchObject({ format: 'linea-review-record-1', status: 'complete' });
  await page.locator('.move-entry').nth(3).click(); await expect(facts(page)).toContainText('checkmate');
  await page.locator('.move-entry').nth(1).click(); const list = facts(page).getByRole('listitem').getByRole('button'); await expect(list.first()).toBeVisible(); if (await list.count() > 1) { await list.nth(1).click(); await expect(list.nth(1)).toHaveAttribute('aria-pressed', 'true'); }
  await page.keyboard.press('Home'); await clickMove(page, 'd2', 'd4'); await expect(facts(page)).toHaveCount(0);
});

test('nobody sees the facts without asking for them', async ({ page }) => { await page.goto('/sample'); await importText(page, matePgn); await openMoves(page); await expect(page.locator('.gr-moves')).toBeVisible(); await expect(facts(page)).toHaveCount(0); });

test('the page never waits for facts, and going through a game quickly shows the last move', async ({ page }) => {
  await open(page, real); await page.evaluate(() => { window.__longest = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__longest = Math.max(window.__longest, entry.duration); }).observe({ type: 'longtask' }); });
  await chart(page).focus(); for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowRight');
  await expect(chart(page)).toHaveAttribute('aria-valuenow', '40'); await expect(facts(page)).not.toContainText('Working out', { timeout: 20000 }); await expect(facts(page)).toContainText('Threat before');
  test.info().annotations.push({ type: 'longest task', description: `${await page.evaluate(() => Math.round(window.__longest))} ms` });
});

for (const [width, height] of [[1440, 900], [320, 568]]) test(`the panel fits and is accessible at ${width}x${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, matePgn); await page.locator('.move-entry').nth(2).click(); await expect(facts(page)).toContainText('allows-mate');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); const scan = await new AxeBuilder({ page }).include('.review-facts').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => item.id)).toEqual([]);
});
