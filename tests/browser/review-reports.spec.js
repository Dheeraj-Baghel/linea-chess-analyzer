import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures.js';
import { collectErrors, counter, importText, matePgn, openImport, reviewed } from './helpers.js';
import { lichessRecord } from '../fixtures/lichess-games.js';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const reports = page => page.getByRole('dialog', { name: 'Recent player reports' });
const complete = page => expect(page.locator('.batch-progress strong')).toHaveText('completed', { timeout: 110000 });
const count = page => page.evaluate(() => window.analysisCommands);
const downloadJson = async (page, name) => {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, name).click()]);
  return JSON.parse((await (await file.createReadStream()).toArray()).join(''));
};
const mockGame = (id, white, black, pgn) => ({
  rules: 'chess', url: `https://www.chess.com/game/live/${id}`, pgn, time_class: 'rapid', time_control: '600', end_time: 1792000000 + id,
  white: { username: white, rating: 1600, result: white === 'Alice' ? 'checkmated' : 'win' },
  black: { username: black, rating: 1500, result: black === 'Alice' ? 'checkmated' : 'win' },
});
async function browse(page, provider) {
  const root = 'https://api.chess.com/pub/player/alice/games/';
  await page.route('https://api.chess.com/pub/player/alice', route => route.fulfill({ json: {} }));
  const games = [mockGame(1001, 'Alice', 'Bob', matePgn), mockGame(1000, 'Chris', 'Alice',
    '[White "Chris"]\n[Black "Alice"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0')];
  await page.route(root + '**', route => route.fulfill({ json: route.request().url().endsWith('archives') ? { archives: [root + '2026/09'] } : { games } }));
  await page.route('https://lichess.org/api/games/user/**', route => route.fulfill({ contentType: 'application/x-ndjson', body: JSON.stringify(lichessRecord()) + '\n' }));
  await page.goto('/'); await openImport(page); await button(page, provider).click();
  await page.fill('#provider-username', 'alice'); await button(page, 'Find recent games').click();
  await expect(page.locator('.open-game')).toHaveCount(provider === 'Chess.com' ? 2 : 1);
  expect(await count(page)).toBe(0);
}

test.use({ reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => {
    localStorage.setItem('linea-review-workers', '1'); window.analysisCommands = 0;
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (value, ...rest) {
      if (typeof value === 'string' && /^go /.test(value)) window.analysisCommands++;
      return original.call(this, value, ...rest);
    };
  });
});

test('selected reports resume after a reload, open the right moment, and reuse both colors’ saved results', async ({ page }) => {
  const errors = collectErrors(page);
  await browse(page, 'Chess.com');
  await page.locator('.game-check input').first().check(); await page.locator('.game-check input').last().check();
  await button(page, 'Analyze selected 2').click(); await page.waitForURL('**/player-report/**');
  await button(page, 'Pause batch').click(); await expect(button(page, 'Resume batch')).toBeVisible();
  await page.reload(); await expect(button(page, 'Resume batch')).toBeVisible(); expect(await count(page)).toBe(0);
  await button(page, 'Resume batch').click(); await complete(page);
  expect(await count(page)).toBeGreaterThan(0);
  const { report, manifest } = await downloadJson(page, 'Export player report');
  expect(report.completed).toBe(2); expect(report.moveCount).toBe(5);
  expect(report.games.map(game => game.color)).toEqual(['w', 'b']);
  expect(report.results).toEqual({ win: 0, draw: 0, loss: 2 });
  expect(manifest.selectedGames.some(item => item.pgn)).toBe(false);
  expect(report.exercises).toBeUndefined();
  await page.getByRole('button', { name: /Add \d+ positions? to practice/ }).click();
  await expect(page.locator('.practice-panel')).toContainText('g4');
  await page.keyboard.press('Escape');
  const moment = page.locator('.report-moment').filter({ hasText: 'g4' }).first(); await moment.click();
  await expect(counter(page)).toHaveText('3'); await expect(page.locator('.gr-card h3')).toContainText('g4');
  await button(page, '← Back to player report').click(); await complete(page);
  await page.reload(); await complete(page); expect(await count(page)).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).include('.player-report-page').analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  await button(page, 'Recent local games').click(); await button(page, 'Recent player reports').click();
  await expect(reports(page)).toContainText(/2 selected/);
  await reports(page).locator('.archive-game').first().click(); await complete(page);
  expect(await count(page)).toBe(0); expect(errors).toEqual([]);
});

test('Lichess reports stay local, and reanalyzing a compatible selection does not start Stockfish', async ({ page }) => {
  await browse(page, 'Lichess'); await button(page, 'Analyze all 1').click(); await complete(page);
  const calls = await count(page); expect(calls).toBeGreaterThan(0);
  await button(page, '← Back to games').click(); await button(page, 'Analyze all 1').click(); await complete(page);
  expect(await count(page)).toBe(calls);
  await page.locator('.report-game').first().click(); await expect(counter(page)).toHaveText('4');
  await expect(page.locator('.sample-badge')).toContainText(/LICHESS/i);
});

test('a legacy report link offers export; a fresh review lives alongside the unmodified original', async ({ page }) => {
  await page.goto('/'); await importText(page, matePgn); await reviewed(page);
  // Populate the disposable test browser only, never a user profile.
  const old = await page.evaluate(async () => {
    const db = await new Promise(resolve => { const q = indexedDB.open('linea-library'); q.onsuccess = () => resolve(q.result); });
    const original = await new Promise(resolve => { const q = db.transaction('games').objectStore('games').getAll(); q.onsuccess = () => resolve(q.result[0]); });
    const key = 'historic-pgn', row = { key: `${key}\nold`, gameKey: key, signature: original.signature, snapshot: { text: 'Archive only', extra: [19, 28] } };
    const tx = db.transaction(['games', 'reviews'], 'readwrite');
    tx.objectStore('games').add({ ...original, key }); tx.objectStore('reviews').add(row);
    await new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onabort = reject; }); db.close(); return row;
  });
  await page.goto('/review/historic-pgn'); await expect(button(page, 'Fresh review')).toBeVisible();
  await expect(page.locator('.ov-body')).toContainText('earlier review'); expect(await count(page)).toBe(0);
  await button(page, 'Fresh review').click(); await reviewed(page);
  await page.goto('/player-report/hosted-v1');
  const { reviews } = await downloadJson(page, 'Download saved reports and evidence');
  expect(reviews.find(row => row.key === old.key)).toEqual(old);
  expect(reviews.find(row => row.gameKey === old.gameKey && row.format === 'linea-review-record-1')?.status).toBe('complete');
});
