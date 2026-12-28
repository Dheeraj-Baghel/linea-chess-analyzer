import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { closeTools, importText, matePgn, moveNames as names, openMoves, openTools, overviewReview, reviewed, reviewPanel as panel, reviewStatus as status, scanned as complete, shortDeepCheck, showReview } from './helpers.js';

// The deep check on the screen, with the real engine and real storage. Only the first test searches
// to the real depths; the others are about its course and use short searches.
const control = (page, name) => status(page).filter({ hasText: name });
// Six moves in it are errors for the quick scan.
const pgn = '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 2. Nf3 f6 3. Nxe5 fxe5 4. Qh5+ Ke7 5. Qxe5+ Kf7 6. Bc4+ d5 7. Bxd5+ Kg6 *', TOTAL = 15;
const rows = (page, format) => page.evaluate(async format => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }), all = await new Promise(resolve => { const read = db.transaction('reviews').objectStore('reviews').getAll(); read.onsuccess = () => resolve(read.result); }); db.close(); return all.filter(row => row.format === format); }, format);
const deepRows = page => rows(page, 'linea-deep-record-1'), comparable = ({ info: _, ...record }) => record;
// `through`: so many deep searches are let through before the rest is held back.
async function open(page, { text = pgn, count = 2, through = 0 } = {}) { await page.goto('/sample'); await page.evaluate(([value, through]) => { localStorage.setItem('linea-review-workers', String(value)); window.__letThrough = through; }, [count, through]); await importText(page, text); await showReview(page); await complete(page); }
const running = page => expect(status(page)).toContainText(/^Checking \d+\/\d+/, { timeout: 45000 });
const finished = async page => { await expect.poll(async () => (await deepRows(page))[0]?.status, { timeout: 45000 }).toBe('complete'); await reviewed(page); };
const labels = async page => { await openMoves(page); const list = await names(page); await overviewReview(page); return list; };
// Counts engine searches, and holds the deep ones back until __release(), after the first __letThrough.
const hold = page => page.addInitScript(() => {
  const post = Worker.prototype.postMessage; window.__held = []; window.__letThrough = 0; window.__searches = [];
  Worker.prototype.postMessage = function (command, ...rest) { const text = String(command); if (text.startsWith('go ')) window.__searches.push(text); if (/^go depth (16|20) /.test(text) && window.__held && window.__letThrough-- <= 0) window.__held.push(() => post.call(this, command, ...rest)); else post.call(this, command, ...rest); };
  window.__release = () => { const held = window.__held; window.__held = null; for (const send of held || []) send(); };
});

test('quick labels come first, then the critical moves are searched to the real depths into a record of their own', async ({ page }) => {
  test.setTimeout(150000); await hold(page); await open(page, { text: matePgn }); await running(page);
  const quick = await labels(page); expect(quick[2]).toBe('Go to 2. g4, Blunder'); await expect.poll(async () => (await rows(page, 'linea-review-record-1'))[0]?.status).toBe('complete'); const [scan] = await rows(page, 'linea-review-record-1');
  await page.evaluate(() => window.__release()); await expect.poll(async () => (await deepRows(page))[0]?.status, { timeout: 100000 }).toBe('complete'); await reviewed(page);
  const [record] = await deepRows(page), searches = await page.evaluate(() => window.__searches), deep = searches.filter(text => /depth (16|20)/.test(text)); for (const text of deep) expect(text).toMatch(/^go depth (16 nodes 1000000|20 nodes 2000000)$/); expect(searches.indexOf(deep[0])).toBe(4); // After the four searches of the scan.
  expect(record.positions[3].results[16]).toMatchObject({ mate: -1, winner: 'b', bestMove: 'd8h4', steps: [{ mate: -1 }, { mate: -1 }] }); expect(await rows(page, 'linea-review-record-1')).toEqual([scan]);
  const last = await labels(page); expect(last[2]).toBe('Go to 2. g4, Blunder'); await page.reload(); await reviewed(page); await page.waitForTimeout(600); await expect.poll(() => labels(page)).toEqual(last); expect(await page.evaluate(() => window.__searches)).toEqual([]);
});

test('a stopped check keeps the quick labels, and goes on later to the same record', async ({ page, browser, baseURL }) => {
  test.setTimeout(120000); await shortDeepCheck(page); await hold(page); await open(page, { through: 4 }); await running(page); await expect.poll(async () => (await deepRows(page))[0]?.positions.flatMap(item => Object.keys(item.results)).length).toBe(4);
  await control(page, 'Checking').click(); await expect(control(page, 'Finish review')).toBeVisible(); for (const name of await labels(page)) expect(name).toMatch(/, [A-Z][a-z]+$/);
  // A move whose label may still change says so for screen readers.
  await openMoves(page); let waiting = 0; await page.keyboard.press('Home'); for (let i = 1; i < TOTAL; i++) { await page.keyboard.press('ArrowRight'); waiting += await panel(page).locator('.gr-card').getByText('quick label').count(); } expect(waiting).toBeGreaterThan(0); await overviewReview(page);
  await page.reload(); await complete(page); await overviewReview(page); await expect(control(page, 'Finish review')).toBeVisible(); await page.waitForTimeout(600); expect(await page.evaluate(() => window.__searches)).toEqual([]);
  await page.evaluate(() => window.__release()); await control(page, 'Finish review').click(); await finished(page); const [record] = await deepRows(page), last = await labels(page);
  const other = await browser.newContext({ baseURL }), plain = await other.newPage(); await plain.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' })); await shortDeepCheck(plain); await open(plain, { count: 4 }); await finished(plain); expect(comparable((await deepRows(plain))[0])).toEqual(comparable(record)); expect(await labels(plain)).toEqual(last); await other.close();
});

test('an older review without a deep check can be finished and is not searched again', async ({ page }) => {
  await shortDeepCheck(page); await hold(page); await page.goto('/sample'); await page.evaluate(() => window.__release()); await importText(page, pgn); await finished(page); const last = await labels(page), [scan] = await rows(page, 'linea-review-record-1');
  await page.evaluate(async () => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }), tx = db.transaction('reviews', 'readwrite'), store = tx.objectStore('reviews'), all = store.getAll(); all.onsuccess = () => { for (const row of all.result) if (row.format === 'linea-deep-record-1') store.delete(row.key); }; await new Promise(resolve => { tx.oncomplete = resolve; }); db.close(); });
  await page.reload(); await complete(page); await overviewReview(page); await expect(control(page, 'Finish review')).toBeVisible(); expect(await page.evaluate(() => window.__searches)).toEqual([]); await page.evaluate(() => window.__release()); await control(page, 'Finish review').click(); await finished(page);
  expect(await labels(page)).toEqual(last); expect((await page.evaluate(() => window.__searches)).filter(text => text === 'go depth 12 nodes 400000' )).toEqual([]); // None of the scan: the texts are kept as the app sent them, before they are shortened.
  expect(await rows(page, 'linea-review-record-1')).toEqual([scan]);
});

test('live analysis and leaving the board pause the check, and it goes on where it was', async ({ page }) => {
  await shortDeepCheck(page); await hold(page); await open(page, { through: 3 }); await running(page);
  await openTools(page); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click(); await page.evaluate(() => window.__release()); await expect(page.locator('.pv-moves button').first()).toBeVisible({ timeout: 20000 }); await closeTools(page); await expect(panel(page)).toContainText('Paused for live analysis.');
  await page.evaluate(() => { window.__held = []; window.__letThrough = 2; }); await control(page, 'Finish review').click(); await running(page); await openTools(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible(); await page.evaluate(() => window.__release()); await expect.poll(async () => (await deepRows(page))[0]?.status).toBe('unfinished'); await page.goBack(); await control(page, 'Finish review').click(); await finished(page);
});

test('an uncertain label is told for screen readers, with the move only', async ({ page }) => {
  await shortDeepCheck(page); await page.route('**/src/review/deep/rules.js*', async route => { const response = await route.fetch(), body = (await response.text()).replace('uncertain: decided.get(ply) === top && judge(ply, top).uncertain', 'uncertain: decided.has(ply)'); expect(body).toContain('uncertain: decided.has(ply)'); await route.fulfill({ response, body }); });
  await open(page); await finished(page); await openMoves(page); await page.keyboard.press('Home'); let marked = 0; for (let i = 1; i < TOTAL; i++) { await page.keyboard.press('ArrowRight'); marked += await panel(page).locator('.gr-card').getByText('label uncertain').count(); } expect(marked).toBeGreaterThan(0); expect(await page.locator('.gr-moves').innerText()).not.toContain('uncertain');
});

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390]]) test(`the deep check fits and is accessible at ${width}x${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await shortDeepCheck(page); await hold(page); await open(page, { count: 1, through: 3 }); await running(page); await expect.poll(() => page.evaluate(() => window.__held.length)).toBeGreaterThan(0);
  const check = async name => { expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0); const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${name}: ${item.id} ${item.nodes[0].target}`)).toEqual([]); await page.screenshot({ path: `artifacts/screenshots/deep-${width}-${name}.png` }); };
  await check('running'); await control(page, 'Checking').click(); await expect(control(page, 'Finish review')).toBeVisible(); await check('stopped');
});
