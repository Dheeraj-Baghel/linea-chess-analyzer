import { Chess } from 'chess.js';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures.js';
import { clickMove, collectErrors, counter, importText, matePgn, openMoves, originalPgn, reviewed, showReview } from './helpers.js';

const archive = 'linea-practice-v1', practice = 'linea-practice-v2';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const item = page => page.evaluate(key => Object.values(JSON.parse(localStorage.getItem(key)).items).find(row => row.exercise.ply === 3), practice);
const play = (page, uci) => clickMove(page, uci.slice(0, 2), uci.slice(2, 4));
const start = async page => {
  await page.goto('/'); await importText(page, matePgn); await showReview(page); await reviewed(page); await openMoves(page);
  await button(page, 'Go to 2. g4, Blunder').click();
  await expect(button(page, 'Try this position again')).toBeVisible();
};
const clean = async page => {
  const { violations } = await new AxeBuilder({ page }).include('.drill-page').analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
};

test.use({ reducedMotion: 'reduce' });
test.beforeEach(async ({ page }) => {
  test.setTimeout(140000);
  await page.addInitScript(() => {
    localStorage.setItem('linea-review-workers', '1');
    window.searches = [];
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (value, ...rest) {
      if (typeof value === 'string' && /^go /.test(value)) window.searches.push(value);
      return send.call(this, value, ...rest);
    };
  });
});

test('retry is an independent board: hints, game move, exact solution, reload and original PGN', async ({ page }) => {
  const errors = collectErrors(page);
  await start(page);
  const { exercise } = await item(page);
  const searches = await page.evaluate(() => window.searches.length);
  await expect(button(page, 'Show solution')).toBeVisible();
  const concealed = () => expect(page.locator('.coach-word, .coach-announcement, [data-coach-shape], [data-coach-arrow], [data-explanation-kind], [data-explanation-square], [data-square][aria-label*="coach:"]')).toHaveCount(0);
  await expect(page.locator('.coach-alternative, .explanation-square')).toHaveCount(0);
  await concealed();
  await expect(page.locator('.coach-stage .gr-text')).not.toContainText(exercise.best.san);
  await button(page, 'Try this position again').click();
  const panel = page.locator('.drill-panel');
  await expect(panel).toHaveAttribute('data-retry-status', 'asking');
  await expect(page.locator('[data-square=g2]')).toHaveAttribute('aria-label', /White pawn/);
  await expect(page.locator('.engine-arrow, .illustration-arrow, .board-feedback, .explanation-square')).toHaveCount(0);
  await clean(page);
  await button(page, 'Hint').click(); await expect(page.locator('.drill-hints li')).toHaveCount(1);
  await concealed();
  await button(page, 'Restart exercise').click();
  await expect(page.locator('.drill-hints li')).toHaveCount(0);
  await play(page, exercise.played.uci); await expect(panel).toContainText('That was the game move');
  await concealed();
  await button(page, 'Try again').click(); await play(page, exercise.best.uci);
  await expect(panel).toHaveAttribute('data-retry-status', 'solved');
  await expect(page.locator(`[data-explanation-square="${exercise.best.uci.slice(2,4)}"][data-tone="good"]`)).toHaveCount(1);
  expect(await page.evaluate(() => window.searches.length)).toBe(searches);
  expect((await item(page)).attempts).toMatchObject([{ hints: 1, tries: 2, solved: true, revealed: false }]);
  await button(page, 'Back to the review').first().click();
  await expect(counter(page)).toHaveText('3'); await expect(page.locator('.gr-move.current')).toContainText('g4');
  await expect(page.locator('.coach-alternative')).toContainText(exercise.best.san);
  await expect(page.locator('[data-coach-arrow="move"][data-arrow-from="d8"][data-arrow-to="h4"]')).toHaveCount(1);
  expect((await originalPgn(page)).trim()).toBe(matePgn);
  await page.reload(); await expect(counter(page)).toHaveText('3');
  await button(page, 'Practice').click(); await expect(page.locator('.practice-item').filter({ hasText: 'g4' })).toContainText('1 attempt');
  expect((await item(page)).attempts).toHaveLength(1);
  expect(await page.evaluate(() => window.searches)).toEqual([]); expect(errors).toEqual([]);
});

test('a different legal move is checked by Stockfish with a node limit; an interrupted attempt is not counted', async ({ page }) => {
  await start(page);
  const { exercise } = await item(page);
  const alternative = new Chess(exercise.fen).moves({ verbose: true }).find(m => m.lan !== exercise.played.uci && m.lan !== exercise.best.uci);
  await button(page, 'Try this position again').click();
  await page.evaluate(() => { window.searches = []; });
  await play(page, alternative.lan);
  await expect.poll(() => page.evaluate(() => window.searches.length)).toBe(1);
  expect(await page.evaluate(() => window.searches[0])).toMatch(/^go depth (12|16|20) nodes /);
  await expect(page.locator('.drill-panel')).toHaveAttribute('data-retry-status', /solved|again/, { timeout: 60000 });
  await page.keyboard.press('Escape'); await expect(counter(page)).toHaveText('3');
  const before = await item(page);
  await button(page, 'Try this position again').click(); await expect(page.locator('.drill-panel')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(counter(page)).toHaveText('3');
  expect((await item(page)).attempts).toEqual(before.attempts);
});

test('legacy practice is checked afresh on request, not on load; reveal in a narrow viewport keeps the original archive', async ({ page }) => {
  const board = new Chess(); board.move('f3'); board.move('e5');
  const e = { id: 'archived:3', signature: 'archived', ply: 3, color: 'w', fen: board.fen(), players: { white: 'Alice', black: 'Bob' },
    moveLabel: '2. g4', played: { uci: 'g2g4', san: 'g4' }, best: { uci: 'a1a8' } };
  const raw = JSON.stringify({ version: 1, extra: 'keep', items: { [e.id]: { exercise: e, attempts: [], due: '2020-12-04T00:00:00Z', box: 0 } } });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(({ key, value }) => { localStorage.setItem(key, value); localStorage.setItem('linea.appearance', 'dark'); }, { key: archive, value: raw });
  await page.goto('/'); await button(page, 'Practice').click();
  expect(await page.evaluate(() => window.searches.length)).toBe(0);
  await button(page, 'Practise 1 due position').click();
  await expect(page.locator('.drill-panel')).toBeVisible({ timeout: 60000 });
  expect(await page.evaluate(() => window.searches.length)).toBe(2);
  await expect(page.locator('.drill-board [data-explanation-square], .drill-board [data-explanation-kind]')).toHaveCount(0);
  await clean(page); await button(page, 'Show the answer').click();
  await expect(page.locator('.drill-board [data-explanation-square][data-tone="good"]')).toHaveCount(1);
  await page.locator('.drill-line').getByRole('button',{name:'Start'}).click();
  await expect(page.locator('.drill-board [data-explanation-square]')).toHaveCount(0);
  await expect(page.locator('.drill-board .illustration-arrow')).toHaveCount(1);
  await expect(page.locator('.drill-line')).toBeVisible();
  const saved = await item(page);
  expect(saved.attempts[0]).toMatchObject({ solved: false, revealed: true });
  expect(saved.exercise.best.uci).not.toBe('a1a8');
  expect(await page.evaluate(key => localStorage.getItem(key), archive)).toBe(raw);
  await page.setViewportSize({ width: 844, height: 390 }); await clean(page);
  await button(page, 'Back to practice').first().click();
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Download original practice archive').click()]);
  expect((await (await download.createReadStream()).toArray()).join('')).toBe(raw);
});

test('storage full keeps the attempt available in memory; retry saving persists it once', async ({ page }) => {
  await page.addInitScript(key => {
    const write = Storage.prototype.setItem;
    window.practiceFull = true;
    Storage.prototype.setItem = function (name, data) {
      if (name === key && window.practiceFull) throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return write.call(this, name, data);
    };
  }, practice);
  await start(page); await button(page, 'Try this position again').click(); await button(page, 'Show the answer').click();
  await expect(page.getByRole('alert')).toContainText('only in this tab');
  await page.keyboard.press('Escape'); await button(page, 'Practice').click();
  expect(await page.evaluate(key => localStorage.getItem(key), practice)).toBeNull();
  await page.evaluate(() => { window.practiceFull = false; }); await button(page, 'Retry saving').click();
  await expect(page.getByRole('alert')).toHaveCount(0); expect((await item(page)).attempts).toHaveLength(1);
});

test('an open explanation does not reveal the next retry or make Explain take two clicks',async ({page})=>{
  await start(page);
  await page.getByRole('button',{name:/^Go to 1… e5,/}).click();
  await button(page,'Explain').click();
  await expect(button(page,'Hide')).toHaveAttribute('aria-expanded','true');
  await button(page,'Next').click();
  await expect(button(page,'Show solution')).toBeVisible();
  await expect(button(page,'Explain')).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('.gr-explain, [data-coach-arrow], [data-coach-shape], [data-square][aria-label*="coach:"]')).toHaveCount(0);
  await button(page,'Explain').click();
  await expect(button(page,'Hide')).toHaveAttribute('aria-expanded','true');
  await expect(button(page,'Show solution')).toHaveCount(0);
  await expect(page.locator('.coach-exact')).toContainText('Qh4#');
  await expect(page.locator('[data-arrow-from="d8"][data-arrow-to="h4"][data-coach-arrow="move"]')).toHaveCount(1);
});

test('only a revealed review has touchable words, and no words follow it into playback',async ({page})=>{
  await start(page);
  const targets=page.locator('.coach-word');await expect(targets).toHaveCount(0);
  await expect(page.locator('[data-coach-focus],.coach-announcement')).toHaveCount(0);
  await button(page,'Show solution').click();
  const piece=page.locator('.gr-text [data-word-kind="piece"]').first();await expect(piece).toBeVisible();
  const saved=await item(page),url=page.url(),searches=await page.evaluate(()=>window.searches.length);
  await piece.hover();await expect(piece).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-coach-focus="piece"]').first()).toBeVisible();
  await page.mouse.move(1,1);await expect(piece).toHaveAttribute('aria-pressed','false');
  expect(page.url()).toBe(url);expect(await item(page)).toEqual(saved);expect(await page.evaluate(()=>window.searches.length)).toBe(searches);
  await button(page,'Explain').click();await button(page,'Play reviewed line').click();
  await expect(page.locator('.explanation-summary').first()).toBeVisible();await expect(targets).toHaveCount(0);
  await expect(page.locator('[data-coach-focus],.coach-announcement')).toHaveCount(0);
  await page.keyboard.press('Escape');await expect(piece).toHaveAttribute('aria-pressed','false');
});
