import { test, expect } from './fixtures.js';
import fs from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { clickMove, counter, currentFen, importText, originalPgn, shortPgn, square, start, advancedReview, closeTools, resumeEngine, tool, openImport, expectExistingGame, openMoves, reviewed } from './helpers.js';

// Earlier rail/four-column presentation was intentionally superseded. Preserve
// legality, worker/provenance ownership and draft regressions in the new product.
const output = 'artifacts/testing/product-evolution/final/workspace-regressions';
test.beforeEach(async () => fs.mkdir(output, { recursive: true }));
async function workerTrace(page) {
  await page.addInitScript(() => { window.__jobs = []; const send = Worker.prototype.postMessage; Worker.prototype.postMessage = function (command, ...args) { if (String(command).startsWith('go ')) window.__jobs.push(command); return send.call(this, command, ...args); }; });
  const workers = []; page.on('worker', worker => workers.push(worker.url())); return workers;
}
async function axe(page, name) { const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); await fs.writeFile(`${output}/axe-${name}.json`, JSON.stringify(result, null, 2)); expect(result.violations).toEqual([]); }

test('two columns retain square board, player rows and controller-free layout at desktop and mobile widths', async ({ page }) => {
  await start(page); const measurements = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 1024, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport); if (viewport.width < 768) await page.getByRole('button', { name: 'Board', exact: true }).click();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const size = await page.evaluate(() => { const rect = selector => document.querySelector(selector)?.getBoundingClientRect().toJSON(); return { width: innerWidth, page: document.documentElement.scrollWidth, board: rect('.chessboard'), eval: rect('.eval-track'), report: rect('.review-column'), boardColumn: rect('.board-column'), rail: rect('.tool-rail'), extra: rect('.report-column') }; });
    measurements.push(size); expect(size.page).toBeLessThanOrEqual(viewport.width); expect(Math.abs(size.board.height - size.board.width)).toBeLessThan(1); expect(Math.abs(size.eval.height - size.board.height)).toBeLessThan(1);
    expect(size.rail).toBeUndefined(); expect(size.extra).toBeUndefined(); expect(await page.locator('.navigation-bar').count()).toBe(0);
    if (viewport.width >= 1000) { expect(size.report.width).toBeGreaterThanOrEqual(360); expect(size.report.width).toBeLessThanOrEqual(420); // Analysis page v3 column: minmax(360px, 420px).
      expect(size.boardColumn.bottom).toBeLessThanOrEqual(viewport.height); }
  }
  await fs.writeFile(`${output}/layout-matrix.json`, JSON.stringify(measurements, null, 2));
});

test('advanced toggles and breakpoints retain branch, marks and shared engine', async ({ page }) => {
  const workers = await workerTrace(page); await start(page); await importText(page, shortPgn, 'PGN game'); await reviewed(page); await resumeEngine(page); // Branch from the starting position.
  await clickMove(page, 'd2', 'd4'); await expect(page.locator('.variation-review-card')).toHaveAttribute('data-review-status', 'complete', { timeout: 60000 }); await (await tool(page, 'Rose annotation color')).click(); await square(page, 'c4').click();
  // A branch move pauses position analysis.
  await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  const fen = await currentFen(page), beforeWorkers = workers.length;
  await advancedReview(page); await closeTools(page); // Toggling the tools panel changes nothing.
  for (const width of [1600, 1024, 768, 390, 1440]) { await page.setViewportSize({ width, height: 900 }); await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page); await expect(counter(page)).toHaveText('1'); }
  await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toBeVisible(); await expect(square(page, 'c4').locator('.square-mark')).toHaveCount(1); expect(await currentFen(page)).toBe(fen); expect(await originalPgn(page)).toBe(shortPgn); expect(workers.length).toBe(beforeWorkers);
});

test('PGN/FEN/provider drafts and one pending request survive closing and resizing without auto-import', async ({ page }) => {
  let release; const held = new Promise(resolve => { release = resolve; }); const calls = [];
  await page.route('https://api.chess.com/pub/player/draft-player/games/**', async route => { const url = route.request().url(); calls.push(url); if (url.endsWith('/archives')) await held; await route.fulfill({ json: url.endsWith('/archives') ? { archives: ['https://api.chess.com/pub/player/draft-player/games/2026/10'] } : { games: [{ url: 'https://www.chess.com/game/live/778899', rules: 'chess', pgn: shortPgn, white: { username: 'Alice' }, black: { username: 'draft-player' }, time_class: 'rapid' }] } }); });
  await start(page); await openImport(page);
  let dialog = page.getByRole('dialog'); await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click();
  await dialog.locator('.segmented').getByRole('button', { name: 'PGN game', exact: true }).click(); await dialog.locator('#import-text').fill(shortPgn);
  await dialog.getByRole('button', { name: 'FEN position', exact: true }).click(); await dialog.locator('#import-text').fill('7k/P7/8/8/8/8/8/6K1 w - - 0 1');
  await dialog.locator('.segmented').getByRole('button', { name: 'Chess.com', exact: true }).click(); await dialog.locator('#chesscom-user').fill('draft-player'); await dialog.getByRole('button', { name: 'Find games', exact: true }).click(); await expect.poll(() => calls.length).toBe(1);
  await page.keyboard.press('Escape'); await page.setViewportSize({ width: 390, height: 844 }); await openImport(page); dialog = page.getByRole('dialog');
  await expect(dialog.locator('#chesscom-user')).toHaveValue('draft-player'); release(); await expect(dialog.locator('.archive-game')).toHaveCount(1); expect(calls).toHaveLength(2); await expectExistingGame(page);
  await dialog.getByRole('button', { name: 'FEN position', exact: true }).click(); await expect(dialog.locator('#import-text')).toHaveValue('7k/P7/8/8/8/8/8/6K1 w - - 0 1');
  await dialog.locator('.segmented').getByRole('button', { name: 'PGN game', exact: true }).click(); await expect(dialog.locator('#import-text')).toHaveValue(shortPgn);
});

test('Go to start and confirmed New analysis preserve saved games and clear only current branch and marks', async ({ page }) => {
  await start(page); await importText(page, shortPgn, 'PGN game'); await clickMove(page, 'd2', 'd4'); await (await tool(page, 'Rose annotation color')).click(); await square(page, 'e4').click();
  // Going to the start now steps out of the branch and keeps it as a reopenable line in the move list.
  await page.keyboard.press('Home'); await expect(counter(page)).toHaveText('0'); await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toHaveCount(0);
  const kept = page.getByRole('button', { name: /^Explore 1\. d4/ }); await expect(kept).toBeVisible(); await kept.click();
  await expect(counter(page)).toHaveText('1'); await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toBeVisible(); await expect(square(page, 'e4').locator('.square-mark')).toHaveCount(1);
  await page.getByRole('button', {name: 'More actions'}).click(); await page.getByRole('menuitem', {name: 'New analysis'}).click(); await page.getByRole('button', { name: 'Keep current analysis', exact: true }).click(); await expect(counter(page)).toHaveText('1');
  await page.getByRole('button', {name: 'More actions'}).click(); await page.getByRole('menuitem', {name: 'New analysis'}).click(); await page.getByRole('button', { name: 'Create new analysis', exact: true }).click(); await expect(counter(page)).toHaveText('0'); await expect(page.locator('.move-entry, .inline-line, .square-mark')).toHaveCount(0); await expect(page.locator('.review-column')).toContainText('Position analysis');
  await (await tool(page, 'Recent local games')).click(); await expect(page.getByRole('dialog')).toContainText('Alice');
});

test('on-demand advanced engine and keyboard workspace tabs stay operable without additional workers', async ({ page }) => {
  // The engine is on demand inside Analysis tools; the old Summary/Moves tabs became the
  // move list and, on a phone, the Board/Moves switch.
  const workers = await workerTrace(page); await start(page, { pause: false });
  await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  const count = workers.length, jobs = await page.evaluate(() => window.__jobs.length);
  await closeTools(page); await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Search complete');
  expect(workers.length).toBe(count); expect(await page.evaluate(() => window.__jobs.length)).toBe(jobs); await closeTools(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const tabs = page.getByRole('navigation', { name: 'Analysis workspace views' });
  await tabs.getByRole('button', { name: 'Review', exact: true }).focus(); await page.keyboard.press('Enter');
  await expect(tabs.getByRole('button', { name: 'Review', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('grid')).toHaveCount(0);
  await expect(page.locator('.review-panel')).toBeVisible(); await openMoves(page); await expect(page.locator('.move-entry.current')).toHaveCount(1);
  expect(workers.length).toBe(count); await axe(page, 'phone-moves');
});
