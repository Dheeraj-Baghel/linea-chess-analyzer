import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import { counter, importText, matePgn, openTools, closeTools, originalPgn, shortPgn, shortDeepCheck, clickMove } from './helpers.js';

// The new game review with the real Stockfish build and real IndexedDB.
const panel = page => page.getByRole('region', { name: 'Game review' });
const control = (page, name) => panel(page).getByRole('button', { name, exact: true });
const longPgn = '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 Re8 13. Nf1 Bf8 14. Ng3 g6 *';
const OLD = [
  { key: 'KEY\n{"signature":"SIG","policy":{"id":"balanced"}}', gameKey: 'KEY', signature: 'SIG', updatedAt: '2026-11-01', snapshot: { done: 3, records: { 1: { type: 'brilliant' } }, generation: { status: 'running' } } },
  { key: 'other', gameKey: 'local:other', snapshot: { generation: { status: 'completed' } } },
];

test.beforeEach(async ({ page }) => {
  await shortDeepCheck(page);
  // Records every search. A live search has a time limit, a review search a node limit; one
  // starting while the other kind is still running is recorded as an overlap.
  await page.addInitScript(() => {
    const Native = window.Worker, running = new Map();
    window.__trace = { workers: [], searches: [], overlaps: [], most: 0 }; window.__held = null; // An array holds searches back until a test releases them.
    window.Worker = class extends Native {
      constructor(...args) { super(...args); window.__trace.workers.push(this); this.addEventListener('message', event => { if (/^bestmove/m.test(String(event.data))) running.delete(this); }); }
      postMessage(command, ...rest) {
        if (String(command).startsWith('go ')) {
          const kind = command.includes('movetime') ? 'live' : 'review';
          if ([...running.values()].some(other => other !== kind)) window.__trace.overlaps.push(command);
          running.set(this, kind); window.__trace.searches.push(command); window.__trace.most = Math.max(window.__trace.most, running.size);
          if (window.__held) { window.__held.push(() => super.postMessage(command, ...rest)); return; }
        }
        super.postMessage(command, ...rest);
      }
      terminate() { running.delete(this); super.terminate(); }
    };
  });
});
// Every review search has a node limit; that of the main scan is 400000 and that of a threat search 200000.
const scans = searches => searches.filter(search => search === 'go depth 12 nodes 400000'), threatScans = searches => searches.filter(search => search === 'go depth 12 nodes 200000');
const trace = page => page.evaluate(() => ({ workers: window.__trace.workers.length, searches: window.__trace.searches, overlaps: window.__trace.overlaps, most: window.__trace.most }));
const reviews = page => page.evaluate(async () => {
  const db = await new Promise((resolve, reject) => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
  try { return await new Promise(resolve => { const all = db.transaction('reviews').objectStore('reviews').getAll(); all.onsuccess = () => resolve(all.result); }); } finally { db.close(); }
});
const current = async page => (await reviews(page)).filter(row => row.format === 'linea-review-record-1'), threatRows = async page => (await reviews(page)).filter(row => row.format === 'linea-threat-record-1');
const comparable = ({ info: _, ...record }) => record;
const workers = (page, count) => page.evaluate(value => localStorage.setItem('linea-review-workers', String(value)), count);
async function open(page, pgn, count = 2) { await page.goto('/sample'); await workers(page, count); await importText(page, pgn); await expect(control(page, 'Review')).toBeVisible(); }
const complete = (page, total) => expect(panel(page)).toContainText(`Analysis complete · ${total} positions`, { timeout: 45000 });
const atLeast = (page, count) => expect.poll(() => panel(page).getByRole('progressbar').evaluate(node => node.value).catch(() => 0), { timeout: 30000 }).toBeGreaterThanOrEqual(count);

test('nothing runs until Review is pressed; a finished review is saved once and survives a reload without the engine', async ({ page }) => {
  await open(page, matePgn);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
  expect(await trace(page)).toMatchObject({ workers: 0, searches: [] }); expect(await reviews(page)).toEqual([]);
  await control(page, 'Review').click(); await complete(page, 5);
  const { searches, most } = await trace(page);
  expect(scans(searches)).toHaveLength(4); for (const search of searches) expect(search).toMatch(/^go depth (12 nodes [24]00000|16 nodes 1000000|20 nodes 2000000)$/); expect(most).toBeLessThanOrEqual(2);
  await expect.poll(async () => (await current(page))[0]?.status).toBe('complete');
  const [record] = await current(page);
  // 1. f3 e5 2. g4 allows mate: Black mates in one, then the board is checkmate for Black.
  expect(record.positions[3].result).toMatchObject({ cp: null, mate: -1, winner: 'b', bestMove: 'd8h4' });
  expect(record.positions[4].result).toMatchObject({ source: 'rules', mate: 0, winner: 'b' });
  expect(record.positions.map(item => item.played)).toEqual(['f2f3', 'e7e5', 'g2g4', 'd8h4', null]);
  await expect(control(page, 'Review')).toHaveCount(0); expect(await originalPgn(page)).toBe(matePgn);
  await page.reload(); await complete(page, 5); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] }); expect(await current(page)).toEqual([record]);
  const [file] = await Promise.all([page.waitForEvent('download'), control(page, 'Export JSON').click()]);
  expect(comparable(JSON.parse(await fs.readFile(await file.path(), 'utf8')))).toEqual(comparable(record));
});

test('a review paused, reloaded and resumed equals an uninterrupted one', async ({ page, browser, baseURL }) => {
  await open(page, longPgn); await control(page, 'Review').click(); await atLeast(page, 4);
  await control(page, 'Pause').click(); await expect(panel(page)).toContainText('Paused.');
  await control(page, 'Resume').click(); await atLeast(page, 9); await page.reload();
  await expect(control(page, 'Resume')).toBeVisible(); expect((await trace(page)).searches).toEqual([]);
  const saved = (await current(page))[0], kept = saved.positions.filter(item => item.result).length;
  expect(saved.status).toBe('unfinished'); expect(kept).toBeGreaterThanOrEqual(4); expect(kept).toBeLessThan(29);
  await control(page, 'Resume').click(); await complete(page, 29);
  expect(scans((await trace(page)).searches)).toHaveLength(29 - kept); // Saved positions are not searched again.
  const other = await browser.newContext({ baseURL }), plain = await other.newPage(); await plain.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await open(plain, longPgn, 1); await control(plain, 'Review').click(); await complete(plain, 29);
  for (const item of [page, plain]) await expect.poll(async () => (await current(item))[0].status).toBe('complete');
  expect(comparable((await current(page))[0])).toEqual(comparable((await current(plain))[0])); await other.close();
});

test('live analysis and a review never search at the same time, whichever starts second', async ({ page }) => {
  await open(page, longPgn); await control(page, 'Review').click(); await atLeast(page, 3);
  await openTools(page); await page.getByRole('combobox', { name: 'Target analysis depth' }).selectOption('20'); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click();
  await expect(page.locator('.pv-moves button').first()).toBeVisible({ timeout: 20000 }); await closeTools(page);
  await expect(panel(page)).toContainText('Paused for live analysis.');
  await page.keyboard.press('ArrowRight'); // A new live search is running when the review takes over.
  await page.waitForTimeout(400); await control(page, 'Resume').click(); await complete(page, 29);
  await openTools(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  const { overlaps, searches } = await trace(page); expect(overlaps).toEqual([]); expect(searches.some(search => search.includes('movetime'))).toBe(true);
});

test('cancel discards only the unfinished review and leaves every old record byte for byte', async ({ page }) => {
  await open(page, longPgn);
  const old = await page.evaluate(async rows => {
    const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); });
    const [game] = await new Promise(resolve => { const all = db.transaction('games').objectStore('games').getAll(); all.onsuccess = () => resolve(all.result); });
    const own = JSON.parse(JSON.stringify(rows).replaceAll('KEY', game.key).replaceAll('SIG', game.signature)), tx = db.transaction('reviews', 'readwrite');
    own.forEach(row => tx.objectStore('reviews').put(row)); await new Promise(resolve => { tx.oncomplete = resolve; }); db.close(); return own;
  }, OLD);
  const kept = async () => (await reviews(page)).filter(row => !row.format), sorted = rows => JSON.stringify([...rows].sort((a, b) => a.key < b.key ? -1 : 1));
  await page.reload(); await expect(control(page, 'Review')).toBeVisible(); // An old record is not offered as a review.
  await control(page, 'Review').click(); await atLeast(page, 3); await control(page, 'Cancel').click();
  await expect(control(page, 'Review')).toBeVisible(); await expect.poll(async () => (await current(page)).length).toBe(0); expect(sorted(await kept())).toBe(sorted(old));
  await page.reload(); await expect(control(page, 'Review')).toBeVisible();
  await control(page, 'Review').click(); await complete(page, 29); expect(sorted(await kept())).toBe(sorted(old)); await expect(control(page, 'Cancel')).toHaveCount(0);
});

test('a crashed worker is replaced and its position is searched again', async ({ page }) => {
  await open(page, longPgn); await control(page, 'Review').click(); await atLeast(page, 3);
  await page.evaluate(() => window.__trace.workers.at(-1).dispatchEvent(new ErrorEvent('error')));
  await complete(page, 29); await expect.poll(async () => (await current(page))[0].status).toBe('complete');
  const [record] = await current(page); expect(record.info.crashes).toBe(1); expect(record.positions.every(item => item.result)).toBe(true);
  expect((await trace(page)).workers).toBe(3);
});

test('repeated crashes pause the review with a reason, and Resume finishes it', async ({ page }) => {
  await page.route('**/engine/*.wasm*', route => route.abort()); await open(page, matePgn);
  await control(page, 'Review').click(); await expect(panel(page).getByRole('alert')).toBeVisible({ timeout: 45000 });
  await page.unroute('**/engine/*.wasm*'); await control(page, 'Resume').click(); await complete(page, 5); await expect(panel(page).getByRole('alert')).toHaveCount(0);
});

test('a full disk keeps the results on screen and saves them once there is room', async ({ page }) => {
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; window.__full = true; IDBObjectStore.prototype.put = function (...args) { if (this.name === 'reviews' && window.__full) throw new DOMException('Quota exceeded (test)', 'QuotaExceededError'); return put.apply(this, args); }; });
  await open(page, matePgn); await control(page, 'Review').click(); await complete(page, 5); await expect(panel(page)).toContainText('could not be saved'); expect(await current(page)).toEqual([]);
  await page.evaluate(() => { window.__full = false; }); await page.getByRole('button', { name: 'Retry saving', exact: true }).click();
  await expect.poll(async () => (await current(page))[0]?.status).toBe('complete'); await expect(panel(page)).not.toContainText('could not be saved');
});

test('a second tab cannot review while the first one does', async ({ page, context }) => {
  await open(page, longPgn, 1); await control(page, 'Review').click(); await atLeast(page, 1);
  // The first tab must still be reviewing when the second one tries, however fast the engine is.
  await page.evaluate(() => { window.__held = []; }); await expect.poll(() => page.evaluate(() => window.__held.length)).toBe(1);
  const second = await context.newPage(); await second.goto(page.url()); await control(second, 'Resume').click();
  await expect(panel(second).getByRole('alert')).toContainText('Another Linea tab is analyzing'); await expect(control(page, 'Pause')).toBeVisible();
  await page.evaluate(() => { const held = window.__held; window.__held = null; for (const send of held) send(); }); await complete(page, 29);
  await control(second, 'Resume').click(); await complete(second, 29); // It continues from what the first tab saved.
  await expect(panel(second).getByRole('alert')).toHaveCount(0);
});

test('exploring moves does not disturb a review; leaving the board pauses it', async ({ page }) => {
  await open(page, longPgn); await control(page, 'Review').click(); await atLeast(page, 2);
  await clickMove(page, 'd2', 'd4'); await expect(counter(page)).toHaveText('1'); await expect(control(page, 'Pause')).toBeVisible();
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible();
  await expect.poll(async () => (await current(page))[0]?.status).toBe('unfinished'); await page.waitForTimeout(600);
  const count = (await trace(page)).searches.length; await page.waitForTimeout(800); expect((await trace(page)).searches).toHaveLength(count);
  await page.goBack(); await expect(control(page, 'Resume')).toBeVisible(); await control(page, 'Resume').click(); await complete(page, 29);
});

for (const [label, width, height] of [['desktop', 1440, 900], ['phone', 390, 844], ['small phone', 320, 568], ['rotated phone', 844, 390]]) test(`the review controls fit and are accessible on a ${label}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.goto('/sample'); await workers(page, 1); await importText(page, longPgn);
  if (width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click();
  const check = async name => {
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${name}: ${item.id} ${item.nodes[0].target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
    for (const button of await panel(page).getByRole('button').all()) { const box = await button.boundingBox(); expect(box.height, name).toBeGreaterThanOrEqual(44); expect(box.x + box.width, name).toBeLessThanOrEqual(width); }
    expect((await page.locator('.move-list').boundingBox()).height, `${name}: the move list keeps room`).toBeGreaterThanOrEqual(80);
    await page.screenshot({ path: `artifacts/screenshots/review-${width}-${name}.png` });
  };
  await check('ready'); await control(page, 'Review').click(); await atLeast(page, 2); await control(page, 'Pause').click(); await check('paused'); await control(page, 'Resume').click(); await complete(page, 29); await check('complete');
});

// The threat searches that follow a finished review.
const checking = page => expect(panel(page)).toContainText(/Analysis complete · 29 positions · checking threats \d+ of 29/, { timeout: 45000 });
const checked = async page => { await expect.poll(async () => (await threatRows(page))[0]?.status, { timeout: 45000 }).toBe('complete'); await expect(panel(page)).not.toContainText('checking threats'); await expect(control(page, 'Check threats')).toHaveCount(0); };
// Holds the threat searches back until release(), so a test can look at a check that is running on any machine.
const hold = page => page.addInitScript(() => {
  const post = Worker.prototype.postMessage; window.__threats = []; window.__letThrough = 0;
  Worker.prototype.postMessage = function (command, ...rest) { if (command === 'go depth 12 nodes 200000' && window.__threats && window.__letThrough-- <= 0) window.__threats.push(() => post.call(this, command, ...rest)); else post.call(this, command, ...rest); };
  window.__release = () => { const held = window.__threats; window.__threats = null; for (const send of held) send(); };
});

test('labels are there while threats are still checked; a stopped check waits for Check threats, also after a reload', async ({ page }) => {
  await hold(page); await open(page, longPgn); await page.evaluate(() => { window.__letThrough = 5; });
  await control(page, 'Review').click(); await checking(page); await expect(page.locator('.move-list .review-label')).toHaveCount(28); await expect(page.getByRole('slider', { name: 'Evaluation graph' })).toBeVisible();
  await expect.poll(async () => (await current(page))[0]?.status).toBe('complete'); const [record] = await current(page);
  await expect.poll(async () => (await threatRows(page))[0]?.positions.filter(item => item.result).length).toBe(5); await expect(panel(page)).toContainText('checking threats 5 of 29');
  await control(page, 'Stop threat check').click(); await expect(control(page, 'Check threats')).toBeVisible(); await expect(panel(page)).not.toContainText('checking threats'); await expect(panel(page)).toContainText('Analysis complete · 29 positions');
  expect(await threatRows(page)).toEqual([expect.objectContaining({ status: 'unfinished' })]);
  await page.reload(); await complete(page, 29); await expect(control(page, 'Check threats')).toBeVisible(); await expect(page.locator('.move-list .review-label')).toHaveCount(28); await page.waitForTimeout(600); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] });
  await page.evaluate(() => window.__release()); await control(page, 'Check threats').click(); await checked(page);
  const { searches } = await trace(page); expect(scans(searches)).toEqual([]); expect(threatScans(searches)).toHaveLength(24);
  expect(await current(page)).toEqual([record]); const [threats] = await threatRows(page); expect(threats.positions.every(item => item.result && !item.skipped)).toBe(true);
  await page.reload(); await complete(page, 29); await page.waitForTimeout(600); await expect(control(page, 'Check threats')).toHaveCount(0); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] }); expect(await threatRows(page)).toEqual([threats]);
});

test('live analysis pauses the threat check, Check threats takes the engine back, and leaving the board pauses it', async ({ page }) => {
  await hold(page); await open(page, longPgn); await control(page, 'Review').click(); await checking(page);
  await openTools(page); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click(); await page.evaluate(() => window.__release()); await expect(page.locator('.pv-moves button').first()).toBeVisible({ timeout: 20000 }); await closeTools(page);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400); await page.evaluate(() => { window.__threats = []; window.__letThrough = 3; });
  await control(page, 'Check threats').click(); await checking(page); await openTools(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  await expect.poll(async () => (await threatRows(page))[0]?.positions.filter(item => item.result).length).toBeGreaterThanOrEqual(3);
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible(); await page.evaluate(() => window.__release()); await page.waitForTimeout(800); expect((await threatRows(page))[0].status).toBe('unfinished');
  await page.goBack(); await control(page, 'Check threats').click(); await checked(page); expect((await trace(page)).overlaps).toEqual([]);
});

test('a full disk during the threat check leaves the saved review alone', async ({ page }) => {
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; window.__full = true; IDBObjectStore.prototype.put = function (...args) { if (args[0]?.format === 'linea-threat-record-1' && window.__full) throw new DOMException('Quota exceeded (test)', 'QuotaExceededError'); return put.apply(this, args); }; });
  await open(page, matePgn); await control(page, 'Review').click(); await expect(panel(page)).toContainText('Analysis complete · 5 positions. The threat check could not be saved.', { timeout: 45000 }); expect((await current(page))[0].status).toBe('complete'); expect(await threatRows(page)).toEqual([]);
  await page.evaluate(() => { window.__full = false; }); await page.getByRole('button', { name: 'Retry saving', exact: true }).click(); await checked(page); await expect(panel(page)).not.toContainText('could not be saved');
});

test('threat records keep the rules of the store: own format only, complete stays, only for a saved game, deleted with it', async ({ page }) => {
  await page.goto('/favicon.svg');
  const seen = await page.evaluate(async pgn => {
    const [{ createLibrary }, { parseGame }, { threatKey, THREAT_FORMAT }, { reviewKey, REVIEW_FORMAT }] = await Promise.all([import('/src/library.js'), import('/src/chess.js'), import('/src/review/engine/threats.js'), import('/src/review/engine/record.js')]);
    const library = createLibrary({ name: `threat-proof-${crypto.randomUUID()}` }), { key: gameKey, signature } = await library.saveGame(parseGame(pgn)), target = { gameKey, signature }, key = threatKey(target), seen = {};
    const row = (status, mark) => ({ key, format: THREAT_FORMAT, gameKey, signature, status, mark }), mark = async () => (await library.readThreats(target))?.mark ?? null;
    const review = { key: reviewKey(target), format: REVIEW_FORMAT, gameKey, signature, status: 'unfinished' }; await library.saveReview(review); await library.put('reviews', { key: 'old', gameKey: 'other', format: 'x' });
    seen.first = [await library.saveThreats(row('unfinished', 1)), await mark()]; seen.wrongFormat = await library.saveThreats({ ...row('complete', 2), format: REVIEW_FORMAT }); seen.wrongGame = await library.saveThreats({ ...row('complete', 2), signature: 'x' }); seen.reviewAsThreats = await library.saveReview(row('complete', 2));
    await library.removeUnfinishedThreats(target); seen.removed = [await mark(), (await library.readReview(target)).status];
    await library.saveThreats(row('complete', 3)); seen.overwritten = await library.saveThreats(row('unfinished', 4)); await library.removeUnfinishedThreats(target); await library.removeUnfinishedReview(target); seen.kept = [await mark(), await library.readReview(target)]; seen.repaired = [await library.saveThreats(row('complete', 5)), await mark()];
    await library.put('reviews', { ...row('unfinished', 6), format: 'x' }); seen.foreign = [await library.readThreats(target), await library.saveThreats(row('complete', 7))]; await library.removeUnfinishedThreats(target); seen.foreignStays = (await library.read('reviews', key)).mark;
    await library.put('reviews', row('complete', 8)); await library.saveReview(review); await library.deleteGame(gameKey); seen.afterDelete = (await library.all('reviews')).map(item => item.key); seen.afterDeleteSave = await library.saveThreats(row('complete', 9)); library.close(); return seen;
  }, matePgn);
  expect(seen).toEqual({ first: [true, 1], wrongFormat: false, wrongGame: false, reviewAsThreats: false, removed: [null, 'unfinished'], overwritten: false, kept: [3, null], repaired: [true, 5], foreign: [null, false], foreignStays: 6, afterDelete: ['old'], afterDeleteSave: false });
});

for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [844, 390]]) test(`the threat check moves nothing at ${width}x${height}`, async ({ page }) => {
  await hold(page); await page.setViewportSize({ width, height }); await page.goto('/sample'); await workers(page, 1); await importText(page, longPgn); if (width < 768) await page.getByRole('button', { name: 'Moves', exact: true }).click();
  await page.evaluate(() => { window.__letThrough = 12; }); await control(page, 'Review').click(); await checking(page); await expect(panel(page)).toContainText('checking threats 12 of 29');
  const measure = async name => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
    for (const button of await panel(page).getByRole('button').all()) { const box = await button.boundingBox(); expect(box.height, name).toBeGreaterThanOrEqual(44); expect(box.x + box.width, name).toBeLessThanOrEqual(width); }
    const list = await page.locator('.move-list').boundingBox(); expect(list.height, `${name}: the move list keeps room`).toBeGreaterThanOrEqual(80); await page.screenshot({ path: `artifacts/screenshots/threats-${width}-${name}.png` });
    return [(await panel(page).boundingBox()).height, list.y, list.height];
  };
  const running = await measure('running'), scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${item.id} ${item.nodes[0].target}`)).toEqual([]);
  await control(page, 'Stop threat check').click(); await expect(control(page, 'Check threats')).toBeVisible(); expect(await measure('stopped')).toEqual(running);
  await page.evaluate(() => window.__release()); await control(page, 'Check threats').click(); await checked(page); expect(await measure('finished')).toEqual(running);
});
