import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { importText, moveNames, openMoves, overviewReview, reviewed, reviewStatus as status, scanned as complete, shortDeepCheck, showReview } from './helpers.js';

// Forced, Book, Brilliant, Great and Miss on the screen, with the real engine, real storage and short searches.
test.beforeEach(({ page }) => shortDeepCheck(page));
const control = (page, name) => status(page).filter({ hasText: name });
// The Damiano: known moves, 5... Kf7 as the only legal move, and serious errors.
const pgn = '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 2. Nf3 f6 3. Nxe5 fxe5 4. Qh5+ Ke7 5. Qxe5+ Kf7 6. Bc4+ d5 7. Bxd5+ Kg6 *', FORCED = 9;
const names = async page => { await openMoves(page); const list = await moveNames(page); await overviewReview(page); return list; };
const rows = (page, format) => page.evaluate(async format => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }), all = await new Promise(resolve => { const read = db.transaction('reviews').objectStore('reviews').getAll(); read.onsuccess = () => resolve(read.result); }); db.close(); return all.filter(row => row.format === format); }, format);
const specialRows = page => rows(page, 'linea-special-record-1'), comparable = ({ info: _, ...record }) => record;
const finished = async page => { await expect.poll(async () => (await specialRows(page))[0]?.status, { timeout: 45000 }).toBe('complete'); await reviewed(page); };
// The deep check is over and the searches of this stage are held back.
const searching = page => expect.poll(() => page.evaluate(() => window.__held?.length ?? 0), { timeout: 45000 }).toBeGreaterThan(0);
async function open(page) { await page.goto('/sample'); await importText(page, pgn); await showReview(page); await complete(page); }
// Holds back the searches that leave a move out, which only this stage makes, until __release().
const hold = page => page.addInitScript(() => {
  const post = Worker.prototype.postMessage; window.__held = []; window.__searches = [];
  Worker.prototype.postMessage = function (command, ...rest) { const text = String(command); if (text.startsWith('go ')) window.__searches.push(text); if (/^go .* searchmoves /.test(text) && window.__held) window.__held.push(() => post.call(this, command, ...rest)); else post.call(this, command, ...rest); };
  window.__release = () => { const held = window.__held; window.__held = null; for (const send of held || []) send(); };
});

test('special labels appear once, stay, and come back without the engine; nothing about them is saved', async ({ page }) => {
  await page.addInitScript(() => { window.__seen = {}; new MutationObserver(() => document.querySelectorAll('.gr-move.move-entry').forEach((node, i) => { const label = node.getAttribute('aria-label').split(', ')[1] ?? null, list = window.__seen[i] ??= []; if (label && list.at(-1) !== label) list.push(label); })).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label'] }); });
  await page.goto('/sample'); await importText(page, pgn); await openMoves(page); await expect.poll(async () => (await specialRows(page))[0]?.status, { timeout: 45000 }).toBe('complete'); await overviewReview(page); await reviewed(page); const labels = await names(page);
  expect(labels[0]).toMatch(/, Book$/); expect(labels[FORCED]).toBe('Go to 5… Kf7, Forced'); expect(labels.every(name => /, [A-Z][a-z]+$/.test(name))).toBe(true);
  const seen = await page.evaluate(() => window.__seen), special = /^(Brilliant|Great|Book|Forced|Miss)$/; for (const list of Object.values(seen)) { const at = list.findIndex(label => special.test(label)); if (at >= 0) expect(at, list.join(' > ')).toBe(list.length - 1); }
  const workers = []; page.on('worker', worker => { if (/engine/.test(worker.url())) workers.push(worker.url()); }); await page.reload(); await complete(page); await expect.poll(() => names(page)).toEqual(labels); expect(workers).toEqual([]);
  const [record] = await specialRows(page); expect(record.searches.length).toBeGreaterThan(0); expect(JSON.stringify(record)).not.toMatch(/"label"|forced|linea-special-1/i);
});

test('a stopped search shows no Great or Brilliant, and goes on later to the same labels', async ({ page, browser, baseURL }) => {
  test.setTimeout(120000); await hold(page); await open(page); await searching(page);
  await control(page, 'Checking').click(); await expect(control(page, 'Finish review')).toBeVisible(); const before = await names(page); expect(before[FORCED]).toContain('Forced'); expect(before.filter(name => /Great|Brilliant/.test(name))).toEqual([]);
  await page.reload(); await complete(page); await overviewReview(page); await expect(control(page, 'Finish review')).toBeVisible(); await page.waitForTimeout(600); expect(await page.evaluate(() => window.__searches)).toEqual([]);
  await page.evaluate(() => window.__release()); await control(page, 'Finish review').click(); await finished(page); const labels = await names(page), [record] = await specialRows(page);
  const other = await browser.newContext({ baseURL }), plain = await other.newPage(); await plain.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' })); await shortDeepCheck(plain); await open(plain); await finished(plain);
  expect(comparable((await specialRows(plain))[0])).toEqual(comparable(record)); expect(await names(plain)).toEqual(labels); await other.close();
});

test('an older review shows Forced, Book and Miss at once, and searches for the others only when asked', async ({ page }) => {
  await open(page); await finished(page); const labels = await names(page);
  await page.evaluate(async () => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }), tx = db.transaction('reviews', 'readwrite'), store = tx.objectStore('reviews'), all = store.getAll(); all.onsuccess = () => { for (const row of all.result) if (row.format === 'linea-special-record-1') store.delete(row.key); }; await new Promise(resolve => { tx.oncomplete = resolve; }); db.close(); });
  await hold(page); await page.reload(); await complete(page); await expect.poll(async () => (await names(page))[0]).toMatch(/, Book$/); const old = await names(page); old.forEach((name, i) => { if (!/Great|Brilliant/.test(labels[i])) expect(name).toBe(labels[i]); }); expect(await page.evaluate(() => window.__searches)).toEqual([]);
  await page.evaluate(() => window.__release()); await control(page, 'Finish review').click(); await finished(page); expect(await names(page)).toEqual(labels); expect((await page.evaluate(() => window.__searches)).filter(text => text === 'go depth 12 nodes 400000')).toEqual([]); // The scan is not made again.
});

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390]]) test(`every label in the guided review is accessible at ${width}x${height}, in both themes`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page); await finished(page); await openMoves(page); await page.getByRole('button', { name: 'Go to 5… Kf7, Forced', exact: true }).click(); await expect(page.locator('.gr-card h3')).toHaveText('Kf7 is the only legal move');
  for (const theme of ['light', 'dark']) { await page.evaluate(mode => { document.documentElement.dataset.theme = mode; }, theme); const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${theme}: ${item.id} ${item.nodes[0].target}`)).toEqual([]); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
