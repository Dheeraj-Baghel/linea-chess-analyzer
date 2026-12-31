import { test, expect } from './fixtures.js';
import fs from 'node:fs/promises';
import { clickMove, counter, currentFen, importText, originalPgn, shortPgn, square, start, advancedReview, closeTools, openMoves, reviewed, tool } from './helpers.js';

const screenshots = 'artifacts/screenshots/phase1';
const evidence = 'artifacts/testing/phase1';
// Phase 1F reconciliation: these checks were written for the earlier dark/yellow shell.
// They now assert the same properties (compact shell, exact tokens, state retention,
// accessibility, dialog focus) against the current cream/burnt-orange design and
// analysis page v3, where the engine, settings and import moved out of the review header.
const CANVAS = 'rgb(250, 247, 242)', ACTION = 'rgb(196, 82, 38)';
test.beforeEach(async () => { await fs.mkdir(screenshots, { recursive: true }); await fs.mkdir(evidence, { recursive: true }); });

async function dimensions(page) {
  return page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
    return { width: innerWidth, height: innerHeight, pageWidth: document.documentElement.scrollWidth, header: rect('.workspace-topbar'), board: rect('.chessboard'), evaluation: rect('.eval-track'), boardColumn: rect('.board-column'), shell: rect('.workspace') };
  });
}
test('L02 compact desktop shell, exact theme tokens and unchanged native engine', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, { pause: false });
  await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  const engineText = await page.locator('.engine-status, .depth-label').evaluateAll(nodes => nodes.map(node => ({ text: node.textContent.trim(), font: parseFloat(getComputedStyle(node).fontSize) })));
  await closeTools(page);
  await expect(page.locator('.chessboard')).toHaveClass(/theme-neutral/);
  await expect(page.locator('.workspace-heading, .workspace-mark')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /^Ruy Lopez · an open-ended study/, level: 1 })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Threat|Threads|Scan history/i })).toHaveCount(0);
  const size = await dimensions(page);
  expect(size.header.height).toBeGreaterThanOrEqual(44);
  expect(size.header.height).toBeLessThanOrEqual(64);
  expect(size.board.width).toBeGreaterThanOrEqual(480);
  expect(size.board.width).toBeLessThanOrEqual(680);
  expect(Math.abs(size.evaluation.height - size.board.height)).toBeLessThan(1);
  expect(size.boardColumn.bottom).toBeLessThanOrEqual(900);
  expect(size.pageWidth).toBeLessThanOrEqual(1440);
  await expect(page.locator('html')).toHaveCSS('background-color', CANVAS);
  await expect(page.locator('.button.primary').first()).toHaveCSS('background-color', ACTION);
  await openMoves(page); await expect(page.locator('.move-entry.current')).toHaveCount(1); await expect(page.locator('.move-entry.current')).toHaveAttribute('aria-current', 'step');
  const smallText = [...engineText, ...await page.locator('.player-rating, .move-counter > span').evaluateAll(nodes => nodes.map(node => ({ text: node.textContent.trim(), font: parseFloat(getComputedStyle(node).fontSize) })))];
  expect(smallText.length).toBeGreaterThanOrEqual(4); expect(smallText.every(item => item.font >= 12), JSON.stringify(smallText)).toBe(true);
  await page.screenshot({ path: `${screenshots}/desktop-1440.png`, fullPage: true });
  await fs.writeFile(`${evidence}/desktop-layout.json`, JSON.stringify({ ...size, smallText }, null, 2));
});
test('L02 responsive theme has no overflow and preserves visible mobile import/settings', async ({ page }) => {
  await start(page);
  const results = [];
  for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }, { width: 844, height: 390 }, { width: 1440, height: 650 }]) {
    await page.setViewportSize(viewport);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const size = await dimensions(page); results.push(size);
    expect(size.pageWidth, `page overflow at ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(size.width);
    expect(Math.abs(size.board.width - size.board.height)).toBeLessThan(1);
    expect(Math.abs(size.evaluation.height - size.board.height)).toBeLessThan(1);
    expect(size.board.width).toBeLessThanOrEqual(760); expect(size.header.height).toBeLessThanOrEqual(64);
    // Import and Display settings are reached through these two controls at every width.
    await expect(page.getByRole('button', { name: 'Analysis tools', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^← Back/ })).toBeVisible();
    if (viewport.width === 390) {
      const controls = await page.locator('.workspace-topbar button, .mobile-tabs button, .review-back-bar button').evaluateAll(nodes => nodes.filter(node => node.getClientRects().length).map(node => ({ label: node.getAttribute('aria-label') || node.textContent, width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height })));
      expect(controls.map(control => control.label)).toEqual(['← Back', 'Analysis tools', 'More actions', 'Switch to dark mode', 'Board', 'Review']);
      expect(controls.every(control => control.width >= 44 && control.height >= 44), JSON.stringify(controls)).toBe(true);
      await page.screenshot({ path: `${screenshots}/mobile-390.png`, fullPage: true });
    }
    await expect(counter(page)).toHaveText('28');
  }
  // The settings dialog opens from Analysis tools on a phone and fits it.
  await page.setViewportSize({ width: 390, height: 844 });
  await (await tool(page, 'Display settings')).click();
  const box = await page.getByRole('dialog').boundingBox(); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.keyboard.press('Escape'); await expect(counter(page)).toHaveText('28');
  await fs.writeFile(`${evidence}/responsive-layouts.json`, JSON.stringify(results, null, 2));
});
test('L02 saved palettes migrate without changing board state, annotations, original PGN or worker/search identity', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('linea-display-v2', JSON.stringify({ theme: 'walnut', pieces: 'classic', coordinates: true, animation: false, sound: false, moveBadges: true }));
    window.__phase1Searches = [];
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, ...rest) {
      if (typeof message === 'string' && message.startsWith('go ')) window.__phase1Searches.push(message);
      return post.call(this, message, ...rest);
    };
  });
  let workers = 0; page.on('worker', () => { workers++; });
  await start(page, { pause: false });
  await expect(page.locator('.chessboard')).toHaveClass(/theme-walnut/);
  await importText(page, shortPgn, 'PGN game'); await reviewed(page); await advancedReview(page);
  await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click();
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 }); await closeTools(page);
  await clickMove(page, 'd2', 'd4'); await expect(page.locator('.variation-review-card')).toHaveAttribute('data-review-status', 'complete', { timeout: 60000 });
  await (await tool(page, 'Rose annotation color')).click();
  await square(page, 'c4').click();
  // A branch move pauses live analysis. Its own review is over here, so nothing searches any more.
  await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  const fen = await currentFen(page), beforeWorkers = workers;
  const searches = await page.evaluate(() => window.__phase1Searches.length);
  await (await tool(page, 'Display settings')).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Neutral', exact: true }).click();
  await dialog.getByRole('button', { name: 'Slate', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.chessboard')).toHaveClass(/theme-slate/);
  await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toBeVisible();
  await expect(square(page, 'c4').locator('.square-mark')).toHaveCount(1);
  await expect(counter(page)).toHaveText('1');
  expect(await currentFen(page)).toBe(fen);
  expect(await originalPgn(page)).toBe(shortPgn);
  expect(workers).toBe(beforeWorkers);
  expect(await page.evaluate(() => window.__phase1Searches.length)).toBe(searches);
  const stored = await page.evaluate(() => ({ current: JSON.parse(localStorage.getItem('linea-display-v3')), legacy: JSON.parse(localStorage.getItem('linea-display-v2')) }));
  expect(stored.current.theme).toBe('slate'); expect(stored.current.animation).toBe(false); expect(stored.legacy.theme).toBe('walnut');
  await expect(page.locator('html')).toHaveCSS('background-color', CANVAS);
  await fs.writeFile(`${evidence}/preference-state-retention.json`, JSON.stringify({ workers, searches, stored, originalPgnPreserved: true, variationAndMarksPreserved: true }, null, 2));
});

test('L02 short-height keyboard dialogs preserve focus and reduced motion', async ({ page }) => {
  // These dialogs are opened from the home screen. The review
  // screen reaches them through Analysis tools, which the product suite covers.
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/'); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible();
  for (const label of ['Display settings', 'Keyboard shortcuts and help (?)', 'Review my game']) {
    const invoker = page.getByRole('button', { name: label === 'Review my game' ? label : 'More options', exact: true });
    await invoker.click();
    if (label !== 'Review my game') await page.getByRole('button', { name: label, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(500);
    await expect(dialog).toHaveCSS('animation-name', 'none');
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press(i % 3 ? 'Tab' : 'Shift+Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement.closest('[role="dialog"]')))).toBe(true);
    }
    if (label === 'Display settings') await page.screenshot({ path: `${screenshots}/settings-short-height.png` });
    await page.keyboard.press('Escape'); await expect(invoker).toBeFocused();
  }
});
