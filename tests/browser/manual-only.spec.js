import { test, expect } from './fixtures.js';
import { lichessRecord } from '../fixtures/lichess-games.js';

test.use({ reducedMotion: 'reduce' });
const pgn = '[White "Alice"]\n[Black "Bob"]\n\n1. f3 e5 2. g4 Qh4# 0-1';
const square = (page, key) => page.locator(`[data-square="${key}"]`);
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function setup(page) {
  const workers = [], errors = [];
  page.on('worker', worker => workers.push(worker.url()));
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.uci = [];
    window.Worker = class extends Worker {
      postMessage(data, ...args) { if (typeof data === 'string') window.uci.push(data); super.postMessage(data, ...args); }
    };
  });
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Learn/ }).first()).toBeVisible();
  await expect(button(page, 'Analyze my chess life')).toBeVisible();
  // The two ways to open a game (header and main action) carry the name of the live app; no other review entry is here.
  await expect(page.getByRole('button', { name: /review|openings? lab/i })).toHaveCount(2); await expect(page.getByRole('button', { name: 'Review my game', exact: true })).toHaveCount(2);
  await page.locator('.hero-actions button').first().click();
  return async () => {
    await expect(page.locator('#analysis-board')).toBeVisible();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.locator('.board-feedback, .move-icon')).toHaveCount(0);
    expect(await page.evaluate(() => [window.uci, localStorage.getItem('linea-practice-v1')])).toEqual([[], null]);
    expect(workers).toEqual([]); expect(errors).toEqual([]);
  };
}

// Since Phase 8 an imported game is reviewed at once, by Dheeraj's decision of 27 December 2026. Everything
// else keeps waiting: see also review.spec.js.
test('a PGN file: replay, variation, original export and reload; the review starts by itself, live analysis does not', async ({ page }) => {
  await setup(page);
  await button(page, 'PGN game').click();
  await page.locator('input[type=file]').setInputFiles({ name: 'synthetic.pgn', mimeType: 'text/plain', buffer: Buffer.from(pgn) });
  await expect(page.locator('#import-text')).toHaveValue(pgn);
  await page.locator('[aria-label^="PGN player"]').selectOption('w');
  await button(page, 'Load game').click(); await page.waitForURL('**/review/**'); await expect(page.locator('.review-status')).toHaveText('Reviewed', { timeout: 100000 });
  await expect(square(page, 'h4')).toHaveAttribute('aria-label', /Black queen.*last move/);
  await button(page, 'Start Game Review').click(); await expect(page.locator('.move-entry')).toHaveCount(4); await expect(page.locator('.move-counter strong')).toHaveText('1');
  await page.keyboard.press('Home');
  await square(page, 'd2').click(); await square(page, 'd4').click();
  await expect(page.locator('.inline-line')).toContainText('d4');
  await button(page, 'Export').click();
  await button(page, 'Current FEN').click(); await expect(page.locator('#export-text')).toHaveValue(/3P4/);
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download PGN').click()]);
  expect((await (await file.createReadStream()).toArray()).join('').trim()).toBe(pgn);
  await page.keyboard.press('Escape'); await page.waitForTimeout(1200); await page.reload();
  await expect(page.locator('.inline-line')).toContainText('d4'); await page.waitForTimeout(500); expect(await page.evaluate(() => window.uci)).toEqual([]); // Nothing starts by itself when a saved game is opened.
  await button(page, 'Return to game').click();
  await page.keyboard.press('f'); await expect(page.locator('[data-square]').first()).toHaveAttribute('data-square', 'h1');
  await square(page, 'e4').click({ button: 'right' }); await expect(square(page, 'e4')).toHaveAttribute('aria-label', /manually highlighted/);
  await button(page, 'Analysis tools').click(); expect(await page.evaluate(() => window.uci)).toEqual([]);
  // A deep search is still running when Pause is pressed, even on a fast machine.
  await page.getByRole('combobox', { name: 'Target analysis depth' }).selectOption('20');
  await button(page, 'Resume position analysis').click();
  await expect(page.locator('.pv-moves button').first()).toBeVisible();
  await button(page, 'Pause position analysis').click();
  await expect(page.locator('.engine-status')).toContainText('Paused');
  const commands = await page.evaluate(() => window.uci);
  expect(commands.filter(command => command.startsWith('go '))).toHaveLength(1);
  expect(commands).toContain('stop');
});

for (const [name, fen, from, to, piece] of [
  ['castling', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1', 'g1', 'king'],
  ['en passant', '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', 'e5', 'd6', 'pawn'],
  ['promotion', '4k3/P7/8/8/8/8/8/4K3 w - - 0 1', 'a7', 'a8', 'knight'],
]) test(`FEN ${name} remains manual`, async ({ page }) => {
  const idle = await setup(page);
  await button(page, 'Game link / FEN').click(); await button(page, 'FEN position').click();
  await page.fill('#import-text', fen); await button(page, 'Load position').click();
  await square(page, from).focus(); await expect(square(page, from)).toBeFocused();
  if (name === 'castling') await square(page, from).dragTo(square(page, to));
  else { await square(page, from).press('Enter'); await square(page, to).press('Enter'); }
  if (name === 'promotion') {
    await expect(page.locator('.promotion-options button')).toHaveCount(4);
    await button(page, 'Promote to knight').click();
  }
  await expect(square(page, to)).toHaveAttribute('aria-label', new RegExp('White ' + piece));
  if (name === 'en passant') await expect(square(page, 'd5')).toHaveAttribute('aria-label', /empty/);
  if (name === 'castling') await expect(square(page, 'f1')).toHaveAttribute('aria-label', /White rook/);
  await idle();
});

for (const provider of ['Chess.com', 'Lichess', 'game link']) test(`${provider} opens one game and reviews only that one; a reload starts nothing`, async ({ page }) => {
  await setup(page);
  const root = 'https://api.chess.com/pub/player/alice/games/';
  await page.route('https://api.chess.com/pub/player/alice', route => route.fulfill({ json: {} }));
  await page.route(root + '**', route => route.fulfill({ json: route.request().url().endsWith('archives') ? { archives: [root + '2026/09'] } : { games: [{
    rules: 'chess', url: 'https://www.chess.com/game/live/1000', pgn, time_class: 'rapid', time_control: '600', end_time: 1792000000,
    white: { username: 'Alice', rating: 1500, result: 'checkmated' }, black: { username: 'Bob', rating: 1600, result: 'win' },
  }] } }));
  await page.route('https://lichess.org/api/games/user/**', route => route.fulfill({ contentType: 'application/x-ndjson', body: JSON.stringify(lichessRecord()) + '\n' }));
  await page.route('https://lichess.org/game/export/**', route => route.fulfill({ json: lichessRecord() }));
  if (provider === 'game link') {
    await button(page, 'Game link / FEN').click(); await page.locator('.segmented').getByText('Lichess').click();
    await button(page, 'By game link').click(); await page.fill('#lichess-url', 'https://lichess.org/Abcd1234/black#5');
    await button(page, 'Find game').click(); await page.locator('.archive-game').click();
  } else {
    await button(page, provider).click(); await page.fill('#provider-username', provider === 'Chess.com' ? 'alice' : 'bob');
    await button(page, 'Find recent games').click();
    await expect(page.locator('.open-game')).toHaveCount(1);
    await expect(page.locator('.history-avatar')).toHaveAttribute('src', provider === 'Chess.com' ? '/icons/sources/chesscom.png' : '/icons/sources/lichess.png');
    // Phase 9 restores the report button. Browsing must still do no engine work.
    await expect(button(page, 'Analyze all 1')).toBeEnabled();
    expect(await page.evaluate(() => window.uci)).toEqual([]);
    await page.locator('.open-game').click();
  }
  await page.waitForURL('**/review/**');
  await expect(page.locator('.move-counter strong')).toHaveText('4');
  await expect(square(page, 'd8')).toHaveAttribute('aria-label', /empty.*last move/);
  await expect(square(page, 'h4')).toHaveAttribute('aria-label', /Black queen.*last move/);
  await expect(page.locator('.review-status')).toContainText(/Pause|Reviewed/); await expect(page.locator('.review-status')).toHaveText('Reviewed', { timeout: 100000 }); expect(new Set((await page.evaluate(() => window.uci)).filter(command => command.startsWith('go ')).map(command => /nodes/.test(command)))).toEqual(new Set([true])); await page.reload(); await expect(page.locator('.review-status')).toHaveText('Reviewed'); await page.waitForTimeout(500); expect(await page.evaluate(() => window.uci)).toEqual([]);
});
