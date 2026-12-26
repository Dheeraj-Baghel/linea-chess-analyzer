import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { closeTools, importText, matePgn, openTools, shortDeepCheck } from './helpers.js';

// The deep check on the screen, with the real engine and real storage. Only the first test searches
// to the real depths; the others are about its course and use short searches.
const panel = page => page.getByRole('region', { name: 'Game review' }), control = (page, name) => panel(page).getByRole('button', { name, exact: true }), graph = page => page.getByRole('slider', { name: 'Evaluation graph' });
// Six moves in it are errors for the quick scan.
const pgn = '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 2. Nf3 f6 3. Nxe5 fxe5 4. Qh5+ Ke7 5. Qxe5+ Kf7 6. Bc4+ d5 7. Bxd5+ Kg6 *', TOTAL = 15;
const names = page => page.locator('.move-entry').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
const rows = (page, format) => page.evaluate(async format => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }), all = await new Promise(resolve => { const read = db.transaction('reviews').objectStore('reviews').getAll(); read.onsuccess = () => resolve(read.result); }); db.close(); return all.filter(row => row.format === format); }, format);
const deepRows = page => rows(page, 'linea-deep-record-1'), comparable = ({ info: _, ...record }) => record;
async function open(page, text = pgn, count = 2) { await page.goto('/sample'); await page.evaluate(value => localStorage.setItem('linea-review-workers', String(value)), count); await importText(page, text); if (page.viewportSize().width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click(); }
const complete = (page, total = TOTAL) => expect(panel(page)).toContainText(`Analysis complete · ${total} positions`, { timeout: 45000 });
const running = page => expect(panel(page)).toContainText(/deep check \d+ of \d+ moves/, { timeout: 45000 });
const finished = async page => { await expect.poll(async () => (await deepRows(page))[0]?.status, { timeout: 45000 }).toBe('complete'); await expect(panel(page)).not.toContainText(/deep check \d|Quick labels/); };
// Counts engine searches, and holds the deep ones back until __release(), after the first __letThrough.
const hold = page => page.addInitScript(() => {
  const post = Worker.prototype.postMessage; window.__held = []; window.__letThrough = 0; window.__searches = [];
  Worker.prototype.postMessage = function (command, ...rest) { const text = String(command); if (text.startsWith('go ')) window.__searches.push(text); if (/^go depth (16|20) /.test(text) && window.__held && window.__letThrough-- <= 0) window.__held.push(() => post.call(this, command, ...rest)); else post.call(this, command, ...rest); };
  window.__release = () => { const held = window.__held; window.__held = null; for (const send of held || []) send(); };
});

test('quick labels come first, then the critical moves are searched to the real depths into a record of their own', async ({ page }) => {
  test.setTimeout(150000); await hold(page); await open(page, matePgn); await control(page, 'Review').click(); await complete(page, 5); await running(page);
  const quick = await names(page); expect(quick[2]).toBe('Go to 2. g4, Blunder'); await expect.poll(async () => (await rows(page, 'linea-review-record-1'))[0]?.status).toBe('complete'); const [scan] = await rows(page, 'linea-review-record-1');
  await page.evaluate(() => window.__release()); await expect.poll(async () => (await deepRows(page))[0]?.status, { timeout: 100000 }).toBe('complete'); await expect(panel(page)).not.toContainText(/deep check \d|Quick labels/);
  const [record] = await deepRows(page), searches = await page.evaluate(() => window.__searches), deep = searches.filter(text => /depth (16|20)/.test(text)); for (const text of deep) expect(text).toMatch(/^go depth (16 nodes 1000000|20 nodes 2000000)$/); expect(searches.indexOf(deep[0])).toBe(4); // After the four searches of the scan.
  expect(record.positions[3].results[16]).toMatchObject({ mate: -1, winner: 'b', bestMove: 'd8h4', steps: [{ mate: -1 }, { mate: -1 }] }); expect(await rows(page, 'linea-review-record-1')).toEqual([scan]); expect((await names(page))[2]).toBe('Go to 2. g4, Blunder');
  const labels = await names(page); await page.reload(); await complete(page, 5); await page.waitForTimeout(600); expect(await names(page)).toEqual(labels); expect(await page.evaluate(() => window.__searches)).toEqual([]); await expect(control(page, 'Deep check')).toHaveCount(0);
});

test('a skipped check says that the labels are quick ones, and goes on later to the same record', async ({ page, browser, baseURL }) => {
  test.setTimeout(120000); await shortDeepCheck(page); await hold(page); await open(page); await page.evaluate(() => { window.__letThrough = 4; }); await control(page, 'Review').click(); await running(page); await expect.poll(async () => (await deepRows(page))[0]?.positions.flatMap(item => Object.keys(item.results)).length).toBe(4);
  await control(page, 'Skip deep check').click(); await expect(control(page, 'Deep check')).toBeVisible(); await expect(panel(page)).toContainText(/Quick labels, (not deep-checked|\d+ of \d+ moves checked)/); await expect(page.locator('.move-list .review-label')).toHaveCount(TOTAL - 1); await expect(control(page, 'Skip deep check')).toHaveCount(0);
  // A move that still waits says so in its own line, not in the list.
  await graph(page).focus(); let waiting = 0; for (let i = 0; i < TOTAL; i++) { waiting += /quick label/.test(await graph(page).getAttribute('aria-valuetext')); await page.keyboard.press('ArrowRight'); } expect(waiting).toBeGreaterThan(0); expect(await page.locator('.move-list').innerText()).not.toContain('quick');
  await page.reload(); await complete(page); await expect(panel(page)).toContainText('Quick labels'); await page.waitForTimeout(600); expect(await page.evaluate(() => window.__searches)).toEqual([]);
  await page.evaluate(() => window.__release()); await control(page, 'Deep check').click(); await finished(page); const [record] = await deepRows(page), labels = await names(page);
  const other = await browser.newContext({ baseURL }), plain = await other.newPage(); await plain.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' })); await shortDeepCheck(plain); await open(plain, pgn, 4); await control(plain, 'Review').click(); await complete(plain); await finished(plain); expect(comparable((await deepRows(plain))[0])).toEqual(comparable(record)); expect(await names(plain)).toEqual(labels); await other.close();
});

test('an older review without a deep check is offered one and is not searched again', async ({ page }) => {
  await shortDeepCheck(page); await hold(page); await open(page); await page.evaluate(() => window.__release()); await control(page, 'Review').click(); await finished(page); const labels = await names(page), [scan] = await rows(page, 'linea-review-record-1');
  await page.evaluate(async () => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }), tx = db.transaction('reviews', 'readwrite'), store = tx.objectStore('reviews'), all = store.getAll(); all.onsuccess = () => { for (const row of all.result) if (row.format === 'linea-deep-record-1') store.delete(row.key); }; await new Promise(resolve => { tx.oncomplete = resolve; }); db.close(); });
  await page.reload(); await complete(page); await expect(panel(page)).toContainText('Quick labels, not deep-checked'); expect(await page.evaluate(() => window.__searches)).toEqual([]); await page.evaluate(() => window.__release()); await control(page, 'Deep check').click(); await finished(page);
  expect(await names(page)).toEqual(labels); expect((await page.evaluate(() => window.__searches)).filter(text => text === 'go depth 12 nodes 400000')).toEqual([]); expect(await rows(page, 'linea-review-record-1')).toEqual([scan]);
});

test('live analysis and leaving the board pause the check, and it goes on where it was', async ({ page }) => {
  await shortDeepCheck(page); await hold(page); await open(page); await page.evaluate(() => { window.__letThrough = 3; }); await control(page, 'Review').click(); await running(page);
  await openTools(page); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click(); await page.evaluate(() => window.__release()); await expect(page.locator('.pv-moves button').first()).toBeVisible({ timeout: 20000 }); await closeTools(page); await expect(panel(page)).toContainText('Paused for live analysis.'); await expect(panel(page)).toContainText('Quick labels');
  await page.evaluate(() => { window.__held = []; window.__letThrough = 2; }); await control(page, 'Deep check').click(); await running(page); await openTools(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible(); await page.evaluate(() => window.__release()); await expect.poll(async () => (await deepRows(page))[0]?.status).toBe('unfinished'); await page.goBack(); await control(page, 'Deep check').click(); await finished(page);
});

test('an uncertain label is marked in the line of the move only', async ({ page }) => {
  await shortDeepCheck(page); await page.route('**/src/review/deep/rules.js*', async route => { const response = await route.fetch(), body = (await response.text()).replace('uncertain: decided.get(ply) === top && judge(ply, top).uncertain', 'uncertain: decided.has(ply)'); expect(body).toContain('uncertain: decided.has(ply)'); await route.fulfill({ response, body }); });
  await open(page); await control(page, 'Review').click(); await finished(page); await graph(page).focus(); const marked = []; for (let i = 0; i < TOTAL; i++) { if (/label uncertain/.test(await panel(page).locator('.review-value').innerText())) marked.push(i); await page.keyboard.press('ArrowRight'); } expect(marked.length).toBeGreaterThan(0); expect(await page.locator('.move-list').innerText()).not.toContain('uncertain');
});

for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) test(`the deep check moves nothing and is accessible at ${width}x${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await shortDeepCheck(page); await hold(page); await open(page, pgn, 1); await page.evaluate(() => { window.__letThrough = 3; }); await control(page, 'Review').click(); await running(page); await expect.poll(() => page.evaluate(() => window.__held.length)).toBeGreaterThan(0);
  const measure = async name => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0); for (const button of await panel(page).getByRole('button').all()) { const box = await button.boundingBox(); expect(box.height, name).toBeGreaterThanOrEqual(44); expect(box.x + box.width, name).toBeLessThanOrEqual(width); }
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${name}: ${item.id} ${item.nodes[0].target}`)).toEqual([]); const list = await page.locator('.move-list').boundingBox(); expect(list.height, name).toBeGreaterThanOrEqual(80); await page.screenshot({ path: `artifacts/screenshots/deep-${width}-${name}.png` }); return [(await panel(page).boundingBox()).height, list.y, list.height];
  };
  const first = await measure('running'); await control(page, 'Skip deep check').click(); await expect(control(page, 'Deep check')).toBeVisible(); expect(await measure('skipped')).toEqual(first); await page.evaluate(() => window.__release()); await control(page, 'Deep check').click(); await finished(page); await expect(panel(page)).not.toContainText('checking threats', { timeout: 45000 }); expect(await measure('finished')).toEqual(first);
});
