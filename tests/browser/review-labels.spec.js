import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { clickMove, counter, importText, matePgn, shortDeepCheck } from './helpers.js';

test.beforeEach(({ page }) => shortDeepCheck(page));

// Labels and the evaluation graph, with the real engine.
const panel = page => page.getByRole('region', { name: 'Game review' }), graph = page => page.getByRole('slider', { name: 'Evaluation graph' });
const control = (page, name) => panel(page).getByRole('button', { name, exact: true }), icons = page => page.locator('.move-list .review-label');
const complete = page => expect(panel(page)).toContainText('Analysis complete', { timeout: 45000 });
const names = page => page.locator('.move-entry').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
async function review(page, pgn) { await page.goto('/sample'); await importText(page, pgn); if (page.viewportSize().width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click(); await control(page, 'Review').click(); await complete(page); }
// 47 moves, a decisive result, many kinds of label and a mate that is missed and found again.
const real = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '182588901895').pgn;
const comparison = readFileSync('tests/fixtures/review-comparison/linea-review-comparison-games.pgn', 'utf8').split(/\n(?=\[Event )/)[1].trim(); // 121 moves.
const repetition = '1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 5. e4 e5 *';

test('labels appear in the move list with words for screen readers, and survive a reload without the engine', async ({ page }) => {
  const workers = []; page.on('worker', worker => workers.push(worker.url()));
  await page.goto('/sample'); await importText(page, matePgn); await expect(icons(page)).toHaveCount(0); await expect(graph(page)).toHaveCount(0);
  await control(page, 'Review').click(); await complete(page); await expect(icons(page)).toHaveCount(4);
  const labels = await names(page); expect(labels[2]).toBe('Go to 2. g4, Blunder'); expect(labels[3]).toBe('Go to 2… Qh4#, Best'); for (const label of labels) expect(label).toMatch(/, (Best|Excellent|Good|Inaccuracy|Mistake|Blunder)$/);
  const count = workers.length; await page.reload(); await complete(page); expect(await names(page)).toEqual(labels); expect(workers).toHaveLength(count);
  const stored = await page.evaluate(async () => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }); const rows = await new Promise(resolve => { const all = db.transaction('reviews').objectStore('reviews').getAll(); all.onsuccess = () => resolve(all.result); }); db.close(); return JSON.stringify(rows); });
  expect(stored).toContain('linea-review-record-1'); expect(stored).not.toMatch(/blunder|"label"|linea-grading/i); // Labels are never stored.
});

test('changed limits regrade a saved review without the engine', async ({ page }) => {
  await review(page, matePgn); const before = await names(page); expect(before[0]).not.toContain('Blunder');
  const workers = []; page.on('worker', worker => workers.push(worker.url()));
  await page.route('**/src/review/grading/config.js*', async route => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replace(/\["excellent", 2\]|\['excellent', 2\]/, "['blunder', 1000]") }); });
  await page.reload(); await complete(page); const after = await names(page);
  expect(after[2]).toContain('Blunder'); expect(after).not.toEqual(before); expect(after.filter(name => !/Blunder|Best/.test(name))).toEqual([]); expect(workers).toEqual([]);
});

test('labels and the graph grow while a review runs, and a paused one shows no invented label', async ({ page }) => {
  await page.goto('/sample'); await page.evaluate(() => localStorage.setItem('linea-review-workers', '1')); await importText(page, real); await control(page, 'Review').click();
  await expect.poll(() => icons(page).count(), { timeout: 30000 }).toBeGreaterThanOrEqual(3); await control(page, 'Pause').click(); await expect(control(page, 'Resume')).toBeVisible();
  const done = Number((await panel(page).innerText()).match(/(\d+) of 55 positions/)[1]), labelled = await icons(page).count(); expect(labelled).toBe(done - 1); expect(labelled).toBeLessThan(54);
  await graph(page).focus(); await page.keyboard.press('End'); await expect(graph(page)).toHaveAttribute('aria-valuetext', /Not analyzed yet$/); await expect(panel(page).locator('.review-word')).toHaveCount(0);
  await control(page, 'Resume').click(); await complete(page); await expect(icons(page)).toHaveCount(54); await expect(panel(page).locator('.review-word')).toHaveCount(1);
});

test('the graph follows the board, and the mouse and keyboard move through the game', async ({ page }) => {
  await review(page, matePgn); const slider = graph(page); await expect(slider).toHaveAttribute('aria-valuenow', '0'); await expect(slider).toHaveAttribute('aria-valuemax', '4');
  await slider.focus(); await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('1'); await page.keyboard.press('End'); await expect(counter(page)).toHaveText('4');
  await expect(slider).toHaveAttribute('aria-valuetext', '2… Qh4#: Best. Checkmate, Black wins'); await page.keyboard.press('ArrowLeft'); await expect(slider).toHaveAttribute('aria-valuetext', '2. g4: Blunder. Black mates in 1');
  await expect(panel(page).locator('.review-current')).toContainText('Black mates in 1'); expect(await page.locator('.review-graph-dot').evaluate(node => node.style.top)).toBe('100%'); // Mate for Black is the lower edge.
  await page.keyboard.press('Home'); await expect(counter(page)).toHaveText('0');
  const box = await slider.boundingBox(); for (const ply of [3, 1, 4]) { await slider.click({ position: { x: Math.min(box.width - 2, box.width * ply / 4), y: 20 } }); await expect(counter(page)).toHaveText(String(ply)); await expect(slider).toHaveAttribute('aria-valuenow', String(ply)); }
  await page.locator('.move-entry').nth(1).click(); await expect(slider).toHaveAttribute('aria-valuenow', '2'); // The move list moves the graph too.
});

test('a variation has no labels, and the recorded game keeps its own', async ({ page }) => {
  await review(page, matePgn); const before = await names(page); await clickMove(page, 'd2', 'd4'); await expect(page.locator('.variation-strip')).toContainText('d4');
  await expect(page.locator('.variation-strip .review-label')).toHaveCount(0); await expect(panel(page).locator('.review-current')).toHaveText('Your line is not graded'); await expect(panel(page).locator('.review-word')).toHaveCount(0); expect(await names(page)).toEqual(before);
  await expect(graph(page)).toHaveAttribute('aria-valuenow', '0'); await graph(page).focus(); await page.keyboard.press('End'); await expect(page.locator('.variation-strip')).toHaveCount(0); await expect(counter(page)).toHaveText('4');
});

for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) test(`labels and graph at ${width}x${height}: steady layout, room for moves, accessible in both themes`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await review(page, repetition); const slider = graph(page); await slider.focus(); const heights = new Set();
  for (let ply = 0; ply <= 10; ply++) {
    await expect(slider).toHaveAttribute('aria-valuenow', String(ply));
    const size = await page.evaluate(() => { const value = document.querySelector('.review-value'), line = document.querySelector('.review-current'); return { panel: document.querySelector('.review-controls').getBoundingClientRect().height, cut: value.scrollWidth - value.clientWidth, over: line.scrollHeight - line.clientHeight, page: document.documentElement.scrollWidth - innerWidth, list: document.querySelector('.move-list').getBoundingClientRect().height }; });
    heights.add(size.panel); expect(size.cut, `text at ply ${ply}`).toBeLessThanOrEqual(0); expect(size.over).toBeLessThanOrEqual(0); expect(size.page).toBeLessThanOrEqual(0); expect(size.list).toBeGreaterThanOrEqual(80);
    if (ply === 8) { await expect(slider).toHaveAttribute('aria-valuetext', /White \d+% · draw claimable \(third repetition\)$/); await expect(panel(page).locator('.review-value')).toHaveText(/draw claimable$/); }
    if (ply < 10) await page.keyboard.press('ArrowRight');
  }
  expect([...heights]).toHaveLength(1); // The page never jumps from one move to the next.
  for (const theme of ['light', 'dark']) {
    await page.evaluate(mode => localStorage.setItem('linea.appearance', mode), theme); await page.reload(); if (width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click(); await complete(page); await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${theme}: ${item.id} ${item.nodes[0].target}`)).toEqual([]);
  }
});

for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) test(`the current move stays in view at ${width}x${height} when the review appears or the window changes`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await review(page, real); await page.locator('.move-entry').nth(48).click(); await expect(graph(page)).toHaveAttribute('aria-valuenow', '49');
  // How far the current move sticks out of the list, above or below.
  const outside = () => page.evaluate(() => { const list = document.querySelector('.move-list').getBoundingClientRect(), move = document.querySelector('.move-entry[aria-current], .move-entry.current').getBoundingClientRect(); return Math.round(Math.max(0, list.top - move.top, move.bottom - list.bottom)); });
  await expect.poll(outside).toBe(0); await page.waitForTimeout(1500); // The draft with the current move is saved after a pause.
  await page.reload(); if (width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click(); await complete(page); await expect(graph(page)).toHaveAttribute('aria-valuenow', '49'); await expect.poll(outside).toBe(0);
  await page.setViewportSize({ width, height: height - 30 }); await page.waitForTimeout(300); expect(await outside()).toBe(0);
  // Someone who scrolled away to read other moves is left alone.
  await page.locator('.move-list').evaluate(node => { node.scrollTop = 0; }); await page.setViewportSize({ width, height }); await page.waitForTimeout(300); expect(await page.locator('.move-list').evaluate(node => node.scrollTop)).toBe(0);
});

// The cause of a slow review, not its time: the app was drawn once for every finished position.
// A stand-in engine answers at once, so many positions finish between two updates on any machine.
// Each answer is its own task, as from a real worker; otherwise React would join the updates itself.
test('a review draws the app a few times, not once for every position, and still saves them all', async ({ page }) => {
  await page.addInitScript(() => {
    window.__commits = 0; const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onScheduleFiberRoot() {} };
    hook.onCommitFiberRoot = () => { window.__commits++; };
    window.Worker = class extends EventTarget {
      postMessage(command) { const reply = command === 'uci' ? 'uciok' : command === 'isready' ? 'readyok' : command.startsWith('go ') ? 'info depth 12 seldepth 12 multipv 1 score cp 20 nodes 900 nps 900 time 1 pv a2a3 a7a6\nbestmove a2a3' : null; if (reply) { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); this.onmessage?.({ data: reply }); }; port2.postMessage(0); } }
      terminate() {}
    };
  });
  await page.goto('/sample'); await importText(page, comparison); await expect(control(page, 'Review')).toBeVisible(); await page.waitForTimeout(1500); // Let the import settle.
  await page.evaluate(() => { window.__commits = 0; }); await control(page, 'Review').click(); await expect(panel(page)).toContainText('Analysis complete · 122 positions', { timeout: 45000 });
  const commits = await page.evaluate(() => window.__commits); test.info().annotations.push({ type: 'draws', description: String(commits) }); expect(commits).toBeGreaterThan(1); expect(commits).toBeLessThan(40); await expect(icons(page)).toHaveCount(121);
  await page.reload(); await expect(panel(page)).toContainText('Analysis complete · 122 positions'); // Every position was saved, not only the drawn ones.
});
