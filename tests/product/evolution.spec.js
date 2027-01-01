import { test, expect } from '../browser/fixtures.js';
import { openImport, openMoves, showReview } from '../browser/helpers.js';
import fs from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

const pgn = '[Event "Product review fixture"]\n[White "Alice"]\n[Black "Bob"]\n[WhiteElo "1500"]\n[BlackElo "1600"]\n\n1. f3 e5 2. g4 Qh4# 0-1';
const output = 'artifacts/testing/product-evolution/final';
async function providerFixture(page) {
  const calls = [];
  await page.route('https://api.chess.com/pub/player/alice', route => route.fulfill({ json: {} }));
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
  await page.getByRole('button', { name: 'Load more games', exact: true }).click(); await expect(page.locator('.game-browser-row')).toHaveCount(20);
  await page.getByRole('button', { name: 'Load more games', exact: true }).click(); await expect(page.locator('.game-browser-row')).toHaveCount(30);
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

test('history keeps review, selection and navigation usable across themes and sizes', async ({ page }) => {
  await providerFixture(page);
  await page.goto('/games/chesscom/alice');
  const history = page.locator('.games-page');
  const action = name => history.getByRole('button', { name, exact: true });
  await expect(history.locator('.open-game svg.lucide-search')).toHaveCount(10);
  await expect(action('Analyze all 10')).toBeEnabled();
  await history.getByRole('checkbox', { name: 'Select first 10 games' }).check();
  await expect(history.locator('.game-check input:checked')).toHaveCount(10);
  await history.getByRole('checkbox', { name: 'Select first 10 games' }).uncheck();
  await expect(history.locator('.game-check input:checked')).toHaveCount(0);
  const checks = history.locator('.game-check input');
  const newest = await checks.first().getAttribute('aria-label');
  await action('Newest first').click();
  await expect(checks.last()).toHaveAttribute('aria-label', newest);
  await action('Oldest first').click();
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(page.locator('.site-logo strong')).toBeVisible();
      await expect(history.locator('.open-game').first()).toBeVisible();
      await expect(page.getByRole('button', { name: 'Recent player reports' })).toBeVisible();
      if (width < 760) {
        await expect(checks.first()).toBeHidden();
        await action('Select').click();
        await checks.first().check();
        await expect(action('Analyze selected 1')).toBeEnabled();
        await checks.first().uncheck();
        await action('Done').click();
      }
    }
  }
  await expect(action('Refresh history')).toBeEnabled();
  await page.getByRole('button', { name: 'Import game', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await action('Blitz').click();
  await expect(history.locator('.pace small')).toHaveText(Array(10).fill('blitz'));
});

test('the public Chess.com photo loads without a referrer and falls back if unavailable', async ({ page }) => {
  await providerFixture(page);
  const photo = 'https://images.chesscomfiles.com/test/avatar.png';
  await page.route('https://api.chess.com/pub/player/alice', route => route.fulfill({ json: { avatar: photo } }));
  let requested = 0;
  await page.route(photo, route => {
    expect(route.request().headers().referer).toBeUndefined();
    if (++requested === 1) return route.fulfill({ path: 'public/icons/sources/chesscom.svg', contentType: 'image/svg+xml' });
    return route.fulfill({ status: 404 });
  });
  await page.goto('/games/chesscom/alice');
  const avatar = page.locator('.history-avatar');
  await expect(avatar).toHaveAttribute('src', photo);
  await expect.poll(() => avatar.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await page.reload();
  await expect.poll(() => requested).toBe(2);
  await expect(avatar).toHaveAttribute('src', '/icons/sources/chesscom.svg');
});

test('reopening a game shows the last move even after navigating away from it', async ({ page }) => {
  await providerFixture(page);
  await page.goto('/games/chesscom/alice');
  const open = page.locator('.open-game').first();
  const counter = page.locator('.move-counter strong');
  await open.click();
  await expect(page).toHaveURL(/ply=4/);
  await expect(counter).toHaveText('4');
  await expect(page.locator('.navigation-bar')).toHaveCount(0);
  await page.keyboard.press('Home');
  await expect(page).toHaveURL(/ply=0/);
  await page.reload();
  await expect(counter).toHaveText('0');
  await page.goBack(); await expect(page).toHaveURL(/games\/chesscom\/alice/);
  await open.click();
  await expect(page).toHaveURL(/ply=4/);
  await expect(page.locator('[data-square="h4"]')).toHaveAttribute('aria-label', /Black queen.*last move/);
  await openMoves(page);
  await expect(counter).toHaveText('1');
});

test('overview has no playback bar and F flips once without changing the final move', async ({ page }) => {
  await providerFixture(page);
  await page.goto('/games/chesscom/alice');
  await page.locator('.open-game').first().click();
  await expect(page).toHaveURL(/ply=4/);
  const corner = page.locator('.square').first();
  for (const [width, height] of [[871, 555], [1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.navigation-bar')).toHaveCount(0);
    await expect(corner).toHaveAttribute('data-square', 'a8');
    await page.keyboard.down('f');
    await page.keyboard.down('f');
    await page.keyboard.up('f');
    await expect(corner).toHaveAttribute('data-square', 'h1');
    await page.keyboard.press('Shift+F');
    await expect(corner).toHaveAttribute('data-square', 'a8');
    await expect(page.locator('[data-square="h4"]')).toHaveAttribute('aria-label', /Black queen.*last move/);
  }
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  await page.getByRole('button', { name: 'Flip board (F)' }).click();
  await expect(corner).toHaveAttribute('data-square', 'h1');
});

test('the overview and guided review fill the same height without a board controller', async ({ page }) => {
  await providerFixture(page);
  await page.goto('/games/chesscom/alice');
  await page.locator('.open-game').first().click();
  await expect(page.locator('.start-review')).toBeVisible();
  const sizes = new Map();
  for (const guided of [false, true]) {
    if (guided) {
      await openMoves(page);
      await expect(page.locator('.review-panel-heading, .gr-stepper')).toHaveCount(0);
      await expect(page.locator('.gr-back svg')).toBeVisible();
      await expect(page.locator('.gr-back')).toHaveText('');
      const moves = page.locator('.review-panel .review-move-arrows');
      await expect(moves.locator('button:not(.review-play) svg')).toHaveCount(4);
      await moves.getByLabel('Review: play game').click();
      await moves.getByLabel('Review: pause playback').click();
      await expect(moves.getByLabel('Review: play game')).toBeVisible();
      await moves.getByLabel('Review: first position').click();
      await expect(moves.getByLabel('Review: previous move')).toBeDisabled();
      await moves.getByLabel('Review: next move').click();
      await expect(page.locator('.move-entry').first()).toHaveAttribute('aria-current', 'step');
      await moves.getByLabel('Review: last position').click();
      await expect(moves.getByLabel('Review: next move')).toBeDisabled();
      await moves.getByLabel('Review: previous move').click();
      await expect(page.locator('.move-entry').nth(-2)).toHaveAttribute('aria-current', 'step');
      const bar = await page.locator('.review-back-bar').boundingBox();
      const back = page.locator('.review-back-bar .gr-back');
      const arrow = back.locator('svg');
      const idle = await arrow.evaluate(el => getComputedStyle(el).color);
      await back.hover();
      await expect(back).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(arrow).not.toHaveCSS('color', idle);
      await page.mouse.down();
      await expect(back).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(arrow).toHaveCSS('stroke-width', '3px');
      await page.mouse.move(1, 1);
      await page.mouse.up();
      const title = page.locator('.review-back-bar h2');
      await expect(title).toHaveText('Linea Review');
      const heading = await title.boundingBox();
      expect(Math.abs(heading.x + heading.width / 2 - bar.x - bar.width / 2)).toBeLessThan(1);
      const portrait = await page.locator('.coach-portrait').boundingBox();
      const comment = await page.locator('.coach-stage .gr-card').boundingBox();
      expect(bar.y + bar.height).toBeLessThanOrEqual(portrait.y);
      expect(Math.abs(portrait.y - comment.y)).toBeLessThanOrEqual(1);
    }
    for (const [width, height] of [[871, 555], [1024, 768], [1366, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await expect(page.locator('.navigation-bar')).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const board = rect('.chessboard'), panel = rect('.review-panel');
        return Math.max(Math.abs(board.width - board.height), Math.abs(innerHeight - panel.bottom),
          Math.abs(innerHeight - rect('.board-column').bottom), document.documentElement.scrollWidth - innerWidth,
          document.documentElement.scrollHeight - innerHeight);
      })).toBeLessThanOrEqual(8);
      const board = await page.locator('.chessboard').boundingBox();
      if (guided) expect(board).toEqual(sizes.get(width));
      else sizes.set(width, board);
    }
  }
  await page.getByRole('button', { name: 'Back to Overview', exact: true }).click();
  await expect(page.locator('.start-review')).toBeVisible();
});
