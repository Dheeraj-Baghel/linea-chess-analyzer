import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { clickMove, importText, matePgn, shortDeepCheck } from './helpers.js';

test.beforeEach(({ page }) => shortDeepCheck(page));

// The development panel, with the real engine, the real worker and real threat searches.
const panel = page => page.getByRole('region', { name: 'Game review' }), facts = page => page.getByRole('region', { name: 'Move facts (development)' });
const marks = page => page.locator('[data-explanation-square]').evaluateAll(nodes => nodes.map(node => node.dataset.explanationSquare).sort());
const real = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '182588901895').pgn;
async function open(page, pgn) {
  await page.goto('/sample'); await importText(page, pgn); if (page.viewportSize().width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Review', exact: true }).click(); await expect(panel(page)).toContainText('Analysis complete', { timeout: 45000 }); await panel(page).getByRole('button', { name: 'Facts', exact: true }).click();
}

test('facts of the current move with their squares on the board, and none for a variation', async ({ page }) => {
  await open(page, matePgn); await expect(facts(page)).toContainText('No move yet'); expect(await marks(page)).toEqual([]);
  await page.locator('.move-entry').nth(2).click(); // 2. g4 allows mate in one.
  await expect(facts(page)).toContainText('What went wrong: proven'); await expect(facts(page)).toContainText('allows-mate'); await expect(facts(page)).toContainText('Punishment: proven'); await expect(facts(page)).toContainText('Qh4#'); await expect(facts(page)).toContainText('Better move: proven');
  await page.locator('.move-entry').nth(3).click(); await expect(facts(page)).toContainText('checkmate'); await expect.poll(() => marks(page)).toContain('h4');
  await page.locator('.move-entry').nth(1).click(); await expect(facts(page).getByRole('button').first()).toBeVisible(); const first = await marks(page); expect(first.length).toBeGreaterThan(0);
  const list = facts(page).getByRole('button'); if (await list.count() > 1) { await list.nth(1).click(); await expect(list.nth(1)).toHaveAttribute('aria-pressed', 'true'); }
  await clickMove(page, 'd2', 'd4'); await expect(facts(page)).toHaveCount(0); expect(await marks(page)).toEqual([]);
});

test('the page never waits for facts, and going through a game quickly shows the last move', async ({ page }) => {
  await open(page, real); await expect(panel(page).getByRole('button', { name: 'Stop threat check' })).toHaveCount(0, { timeout: 45000 });
  await page.evaluate(() => { window.__longest = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__longest = Math.max(window.__longest, entry.duration); }).observe({ type: 'longtask' }); });
  const workers = page.workers().length; await page.getByRole('slider', { name: 'Evaluation graph' }).focus(); for (let i = 0; i < 40; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('slider', { name: 'Evaluation graph' })).toHaveAttribute('aria-valuenow', '40'); await expect(facts(page)).not.toContainText('Working out', { timeout: 20000 }); await expect(facts(page)).toContainText('Threat before');
  expect(page.workers().length).toBeLessThanOrEqual(workers + 1); test.info().annotations.push({ type: 'longest task', description: `${await page.evaluate(() => Math.round(window.__longest))} ms` });
});

for (const [width, height] of [[1440, 900], [320, 568]]) test(`the panel fits and is accessible at ${width}x${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, matePgn); await page.locator('.move-entry').nth(2).click(); await expect(facts(page)).toContainText('allows-mate');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); const scan = await new AxeBuilder({ page }).include('.review-facts').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => item.id)).toEqual([]);
});
