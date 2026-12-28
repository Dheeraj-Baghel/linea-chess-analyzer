import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { importText, matePgn, reviewed, reviewStatus as status, scanned as complete, shortDeepCheck, showReview } from './helpers.js';

// Accuracy, estimated rating and the parts of the game in the overview, with the real engine and short deep searches.
test.beforeEach(({ page }) => shortDeepCheck(page));
const scores = page => page.getByRole('group', { name: 'Accuracy and estimated game rating' });
const recorded = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '182588901895').pgn; // 27 moves each.
const rated = (white, black) => recorded.replace(/\[WhiteElo "\d+"\]/, `[WhiteElo "${white}"]`).replace(/\[BlackElo "\d+"\]/, `[BlackElo "${black}"]`);
async function open(page, pgn) { await page.goto('/sample'); await importText(page, pgn); await showReview(page); }
const checked = page => expect(scores(page)).toHaveAttribute('data-checking', 'false', { timeout: 45000 });
const lines = page => scores(page).locator('.ov-metric-row').evaluateAll(rows => rows.map(row => [...row.children].filter(node => node.tagName === 'SPAN').map(node => node.innerText.replace(/\s+/g, ' ').trim()))), whys = page => scores(page).locator('.ov-metric-row > span').evaluateAll(nodes => nodes.map(node => node.title));
const parts = page => page.locator('.ov-phase-icon').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));

test('the numbers wait for the first look, change at most once, and come back without the engine', async ({ page }) => {
  await page.addInitScript(() => { window.__seen = []; new MutationObserver(() => { const now = document.querySelector('.ov-metrics')?.innerText; if (now && window.__seen.at(-1) !== now) window.__seen.push(now); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true }); });
  await open(page, rated(1000, 1010)); await complete(page); await checked(page); await reviewed(page); const last = await lines(page); for (const text of last[0]) expect(text).toMatch(/^\d+\.\d$/); for (const text of last[1]) expect(text).toMatch(/^\d+ \d+\u2013\d+$/);
  const seen = await page.evaluate(() => window.__seen), numbers = [...new Set(seen.map(text => (text.match(/\d+\.\d/g) ?? []).join()))]; expect(numbers[0]).toBe(''); expect(numbers.length).toBeLessThanOrEqual(3); // None, the first ones, the checked ones.
  const icons = await parts(page); expect(icons).toHaveLength(6); expect(icons[0]).toMatch(/^White, opening: (Best|Excellent|Good|Inaccuracy|Mistake|Blunder), accuracy \d+\.\d$/);
  const workers = []; page.on('worker', worker => workers.push(worker.url())); await page.reload(); await complete(page); await checked(page); expect(await lines(page)).toEqual(last); expect(await parts(page)).toEqual(icons); expect(workers).toEqual([]);
  const stored = await page.evaluate(async () => { const db = await new Promise(resolve => { const request = indexedDB.open('linea-library'); request.onsuccess = () => resolve(request.result); }), all = await new Promise(resolve => { const read = db.transaction('reviews').objectStore('reviews').getAll(); read.onsuccess = () => resolve(JSON.stringify(read.result)); }); db.close(); return all; });
  expect(stored).not.toMatch(/accuracy|linea-scores|linea-phases/i); // Worked out when shown, never saved.
});

test('no number is shown without a basis, and the reason is', async ({ page }) => {
  await open(page, matePgn); await complete(page); await reviewed(page); expect((await lines(page)).flat().every(text => text.startsWith('—'))).toBe(true); expect((await whys(page))[0]).toBe('Too few moves for an accuracy'); for (const text of await parts(page)) expect(text).toMatch(/: (too few moves|no moves in this part)$/);
  await open(page, recorded); await complete(page); await checked(page); expect((await lines(page))[0][0]).toMatch(/^\d/); expect((await whys(page)).slice(2)).toEqual(Array(2).fill('No estimate: the players’ ratings are too far apart'));
  await open(page, rated(1000, '?').replace('"?"', '""')); await complete(page); await checked(page); expect((await whys(page))[3]).toBe('No estimate: the player’s rating is not known');
});

test('stopping the check keeps the first numbers and says so', async ({ page }) => {
  await page.addInitScript(() => { const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (command, ...rest) { if (!/^go depth (16|20) /.test(command)) post.call(this, command, ...rest); }; });
  await open(page, rated(1000, 1010)); await complete(page); await expect(scores(page)).toContainText('First numbers'); const before = await lines(page);
  await status(page).click(); await expect(status(page)).toHaveText('Finish review'); await expect(scores(page)).toContainText('First numbers'); expect(await lines(page)).toEqual(before);
});

test('the accuracy of a part appears on hover and with the keyboard', async ({ page }) => {
  await open(page, rated(1000, 1010)); await complete(page); await checked(page); const icon = page.locator('.ov-phase-icon').first(), tip = icon.locator('.ov-phase-tip'); await expect(tip).toHaveCSS('opacity', '0'); await icon.hover(); await expect(tip).toHaveCSS('opacity', '1'); await page.mouse.move(0, 0); await expect(tip).toHaveCSS('opacity', '0'); await icon.focus(); await page.keyboard.press('Shift'); await expect(tip).toHaveCSS('opacity', '1');
});

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390], [667, 375], [700, 340], [740, 360]]) test(`the numbers fit at ${width}x${height}, in both themes`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, rated(1000, 1010)); await complete(page); await checked(page);
  const cut = await page.locator('.ov-metric-row > span').evaluateAll(nodes => nodes.map(node => node.scrollWidth - node.clientWidth)); expect(Math.max(...cut)).toBeLessThanOrEqual(0); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (height >= 700 && width >= 1000) expect(await page.locator('.ov-body').evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1); // On a laptop the overview needs no scrolling.
  for (const theme of ['light', 'dark']) { await page.evaluate(mode => { document.documentElement.dataset.theme = mode; }, theme); const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${theme}: ${item.id} ${item.nodes[0].target}`)).toEqual([]); }
});
