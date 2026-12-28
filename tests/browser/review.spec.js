import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { counter, importText, matePgn, openTools, closeTools, originalPgn, overviewReview, reviewed, reviewPanel as panel, reviewStatus as status, scanned, shortDeepCheck, showReview, clickMove } from './helpers.js';

// The new game review with the real Stockfish build and real IndexedDB.
const control = (page, name) => status(page).filter({ hasText: name });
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
// An imported game is reviewed at once.
async function open(page, pgn, count = 2) { await page.goto('/sample'); await workers(page, count); await importText(page, pgn); }
const complete = scanned;
const done = async page => Number((await status(page).innerText()).match(/^(\d+)\//)?.[1] ?? 0);
const atLeast = (page, count) => expect.poll(() => done(page), { timeout: 30000 }).toBeGreaterThanOrEqual(count);

test('an imported game is reviewed at once, saved once, and a reload starts nothing', async ({ page }) => {
  await open(page, matePgn); await reviewed(page);
  const { searches, most } = await trace(page);
  expect(scans(searches)).toHaveLength(4); for (const search of searches) expect(search).toMatch(/^go depth (12 nodes [24]00000|(14|16) nodes 1000000|20 nodes 2000000)( searchmoves( [a-h][1-8][a-h][1-8][qrbn]?)+)?$/); expect(most).toBeLessThanOrEqual(2);
  await expect.poll(async () => (await current(page))[0]?.status).toBe('complete');
  const [record] = await current(page);
  // 1. f3 e5 2. g4 allows mate: Black mates in one, then the board is checkmate for Black.
  expect(record.positions[3].result).toMatchObject({ cp: null, mate: -1, winner: 'b', bestMove: 'd8h4' });
  expect(record.positions[4].result).toMatchObject({ source: 'rules', mate: 0, winner: 'b' });
  expect(record.positions.map(item => item.played)).toEqual(['f2f3', 'e7e5', 'g2g4', 'd8h4', null]);
  expect(await originalPgn(page)).toBe(matePgn);
  await page.reload(); await reviewed(page); await page.waitForTimeout(600); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] }); expect(await current(page)).toEqual([record]);
});

test('a position, the sample and a saved game that is opened start nothing; the sample is reviewed when asked', async ({ page }) => {
  await page.goto('/sample'); await expect(status(page)).toHaveText('Review game'); await importText(page, '7k/P7/8/8/8/8/8/6K1 w - - 0 1', 'FEN position'); await expect(panel(page)).toContainText('Position analysis'); await expect(status(page)).toHaveCount(0);
  await page.goto('/sample'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] }); expect(await reviews(page)).toEqual([]);
  await status(page).click(); await complete(page); expect((await trace(page)).searches.length).toBeGreaterThan(5); expect(await reviews(page)).toEqual([]); // The sample is not saved, so its review is not either.
});

test('a move that is tried in a position without a game is reviewed only when asked', async ({ page }) => {
  await page.goto('/sample'); await importText(page, '4k3/8/8/8/8/8/4q3/R3K3 w Q - 0 1', 'FEN position'); await clickMove(page, 'e1', 'e2'); await expect(panel(page)).toContainText('Move not reviewed'); await page.waitForTimeout(500); expect((await trace(page)).searches).toEqual([]);
  await page.getByRole('button', { name: 'Review this move', exact: true }).click(); await expect(page.locator('.variation-review-card h3[data-label]')).toBeVisible({ timeout: 30000 }); expect(await reviews(page)).toEqual([]);
});

test('a review paused, reloaded and resumed equals an uninterrupted one', async ({ page, browser, baseURL }) => {
  await open(page, longPgn); await atLeast(page, 4); await control(page, 'Pause').click(); await expect(control(page, 'Resume review')).toBeVisible();
  await control(page, 'Resume review').click(); await atLeast(page, 9); await page.reload();
  await expect(control(page, 'Resume review')).toBeVisible(); await page.waitForTimeout(500); expect((await trace(page)).searches).toEqual([]);
  const saved = (await current(page))[0], kept = saved.positions.filter(item => item.result).length;
  expect(saved.status).toBe('unfinished'); expect(kept).toBeGreaterThanOrEqual(4); expect(kept).toBeLessThan(29);
  await control(page, 'Resume review').click(); await complete(page);
  expect(scans((await trace(page)).searches).length).toBeGreaterThanOrEqual(29 - kept); const [record] = await current(page);
  const other = await browser.newContext({ baseURL }), plain = await other.newPage(); await plain.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
  await open(plain, longPgn, 1); await complete(plain);
  for (const item of [page, plain]) await expect.poll(async () => (await current(item))[0].status).toBe('complete');
  expect(record.positions.slice(0, 4)).toEqual(saved.positions.slice(0, 4)); expect(comparable((await current(page))[0])).toEqual(comparable((await current(plain))[0])); await other.close();
});

test('live analysis and a review never search at the same time, whichever starts second', async ({ page }) => {
  await open(page, longPgn); await atLeast(page, 3);
  await openTools(page); await page.getByRole('combobox', { name: 'Target analysis depth' }).selectOption('20'); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click();
  await expect(page.locator('.pv-moves button').first()).toBeVisible({ timeout: 20000 }); await closeTools(page);
  await expect(panel(page)).toContainText('Paused for live analysis.');
  await page.keyboard.press('ArrowRight'); // A new live search is running when the review takes over.
  await page.waitForTimeout(400); await control(page, 'Resume review').click(); await complete(page);
  await openTools(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page);
  const { overlaps, searches } = await trace(page); expect(overlaps).toEqual([]); expect(searches.some(search => search.includes('movetime'))).toBe(true);
});

test('legacy reviews stay byte for byte and offer a separate fresh review', async ({ page }) => {
  await page.goto('/sample'); await importText(page, longPgn); await complete(page);
  const old = await page.evaluate(async rows => {
    const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); });
    const [game] = await new Promise(resolve => { const all = db.transaction('games').objectStore('games').getAll(); all.onsuccess = () => resolve(all.result); });
    const own = JSON.parse(JSON.stringify(rows).replaceAll('KEY', game.key).replaceAll('SIG', game.signature)), tx = db.transaction('reviews', 'readwrite');
    tx.objectStore('reviews').clear(); own.forEach(row => tx.objectStore('reviews').put(row)); await new Promise(resolve => { tx.oncomplete = resolve; }); db.close(); return own;
  }, OLD);
  const kept = async () => (await reviews(page)).filter(row => !row.format), sorted = rows => JSON.stringify([...rows].sort((a, b) => a.key < b.key ? -1 : 1));
  await page.reload(); await expect(control(page, 'Fresh review')).toBeVisible();
  await expect(panel(page)).toContainText('earlier review stays available to download');
  await page.waitForTimeout(500); expect((await trace(page)).searches).toEqual([]);
  await control(page, 'Fresh review').click(); await complete(page); await expect.poll(async () => (await current(page))[0]?.status).toBe('complete'); expect(sorted(await kept())).toBe(sorted(old));
});

test('a crashed worker is replaced and its position is searched again', async ({ page }) => {
  await open(page, longPgn); await atLeast(page, 3);
  await page.evaluate(() => window.__trace.workers.filter(worker => worker.onmessage).at(-1).dispatchEvent(new ErrorEvent('error')));
  await complete(page); await expect.poll(async () => (await current(page))[0].status).toBe('complete');
  const [record] = await current(page); expect(record.info.crashes).toBe(1); expect(record.positions.every(item => item.result)).toBe(true);
});

test('repeated crashes pause the review with a reason, and Resume finishes it', async ({ page }) => {
  await page.route('**/engine/*.wasm*', route => route.abort()); await open(page, matePgn);
  await expect(panel(page).getByRole('alert')).toBeVisible({ timeout: 45000 });
  await page.unroute('**/engine/*.wasm*'); await control(page, 'Resume review').click(); await complete(page); await expect(panel(page).getByRole('alert')).toHaveCount(0);
});

test('a full disk keeps the results on screen and saves them once there is room', async ({ page }) => {
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; window.__full = true; IDBObjectStore.prototype.put = function (...args) { if (this.name === 'reviews' && window.__full) throw new DOMException('Quota exceeded (test)', 'QuotaExceededError'); return put.apply(this, args); }; });
  await open(page, matePgn); await complete(page); await expect(panel(page)).toContainText('could not be saved'); expect(await current(page)).toEqual([]);
  await page.evaluate(() => { window.__full = false; }); await page.getByRole('button', { name: 'Retry saving', exact: true }).click();
  await expect.poll(async () => (await current(page))[0]?.status).toBe('complete'); await expect(panel(page)).not.toContainText('could not be saved');
});

test('a second tab cannot review while the first one does', async ({ page, context }) => {
  await open(page, longPgn, 1); await atLeast(page, 1);
  // The first tab must still be reviewing when the second one tries, however fast the engine is.
  await page.evaluate(() => { window.__held = []; }); await expect.poll(() => page.evaluate(() => window.__held.length)).toBe(1);
  const second = await context.newPage(); await second.goto(page.url()); await control(second, 'Resume review').click();
  await expect(panel(second).getByRole('alert')).toContainText('Another Linea tab is analyzing'); await expect(control(page, 'Pause')).toBeVisible();
  await page.evaluate(() => { const held = window.__held; window.__held = null; for (const send of held) send(); }); await reviewed(page);
  await control(second, 'Resume review').click(); await complete(second); // It continues from what the first tab saved.
  await expect(panel(second).getByRole('alert')).toHaveCount(0);
});

test('a tried move goes before the review, which then goes on by itself; leaving the board pauses it', async ({ page }) => {
  await open(page, longPgn); await atLeast(page, 2);
  await clickMove(page, 'd2', 'd4'); await expect(counter(page)).toHaveText('1'); await expect(page.locator('.variation-review-card h3[data-label]')).toBeVisible({ timeout: 45000 });
  await page.getByRole('button', { name: 'Return to game', exact: true }).click(); await overviewReview(page); await atLeast(page, 5);
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible();
  await expect.poll(async () => (await current(page))[0]?.status).toBe('unfinished'); await page.waitForTimeout(600);
  const count = (await trace(page)).searches.length; await page.waitForTimeout(1200); expect((await trace(page)).searches).toHaveLength(count);
  await page.goBack(); await control(page, 'Resume review').click(); await complete(page); expect((await trace(page)).overlaps).toEqual([]);
});

for (const [label, width, height] of [['desktop', 1440, 900], ['laptop', 1280, 720], ['phone', 390, 844], ['small phone', 320, 568], ['rotated phone', 844, 390]]) test(`the overview fits and is accessible on a ${label}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page, longPgn, 1); await showReview(page);
  const check = async name => {
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${name}: ${item.id} ${item.nodes[0].target}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0);
    for (const button of await panel(page).getByRole('button').all()) { const box = await button.boundingBox(); expect(box.x + box.width, name).toBeLessThanOrEqual(width); }
    await page.screenshot({ path: `artifacts/screenshots/review-${width}-${name}.png` });
  };
  await atLeast(page, 2); await control(page, 'Pause').click(); await check('paused'); await control(page, 'Resume review').click(); await reviewed(page); await check('complete');
});

// The threat searches that follow a finished review.
const checking = async (page, count = 1) => { await scanned(page); await expect.poll(async () => (await threatRows(page))[0]?.positions.filter(item => item.result).length ?? 0, { timeout: 45000 }).toBeGreaterThanOrEqual(count); };
const checked = async page => { await expect.poll(async () => (await threatRows(page))[0]?.status, { timeout: 45000 }).toBe('complete'); await reviewed(page); };
// Holds the threat searches back until release(), so a test can look at a check that is running on any machine.
const hold = page => page.addInitScript(() => {
  const post = Worker.prototype.postMessage; window.__threats = []; window.__letThrough = 0;
  Worker.prototype.postMessage = function (command, ...rest) { if (command === 'go depth 12 nodes 200000' && window.__threats && window.__letThrough-- <= 0) window.__threats.push(() => post.call(this, command, ...rest)); else post.call(this, command, ...rest); };
  window.__release = () => { const held = window.__threats; window.__threats = null; for (const send of held) send(); };
});

const LABELLED = 28, labelled = page => page.locator('.ov-count').evaluateAll(nodes => nodes.reduce((sum, node) => sum + Number(node.textContent), 0));

test('labels are there while threats are still checked; a stopped check waits for Finish review, also after a reload', async ({ page }) => {
  await hold(page); await page.goto('/sample'); await workers(page, 2); await page.evaluate(() => { window.__letThrough = 5; }); await importText(page, longPgn);
  await checking(page, 5); expect(await labelled(page)).toBe(LABELLED); await expect(control(page, 'Checking')).toBeVisible();
  await expect.poll(async () => (await current(page))[0]?.status).toBe('complete'); const [record] = await current(page);
  await control(page, 'Checking').click(); await expect(control(page, 'Finish review')).toBeVisible(); expect(await threatRows(page)).toEqual([expect.objectContaining({ status: 'unfinished' })]);
  await page.reload(); await complete(page); await expect(control(page, 'Finish review')).toBeVisible(); await expect.poll(() => labelled(page)).toBe(LABELLED); await page.waitForTimeout(600); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] });
  await page.evaluate(() => window.__release()); await control(page, 'Finish review').click(); await checked(page);
  const { searches } = await trace(page); expect(scans(searches)).toEqual([]); expect(threatScans(searches)).toHaveLength(24);
  expect(await current(page)).toEqual([record]); const [threats] = await threatRows(page); expect(threats.positions.every(item => item.result && !item.skipped)).toBe(true);
  await page.reload(); await reviewed(page); await page.waitForTimeout(600); expect(await trace(page)).toMatchObject({ workers: 0, searches: [] }); expect(await threatRows(page)).toEqual([threats]);
});

test('live analysis pauses the threat check, Finish review takes the engine back, and leaving the board pauses it', async ({ page }) => {
  await hold(page); await page.goto('/sample'); await page.evaluate(() => { window.__letThrough = 1; }); await importText(page, longPgn); await checking(page);
  const drawer = await openTools(page), close = drawer.getByRole('button', { name: 'Close dialog' });
  const closeTop = async () => (await close.boundingBox()).y;
  const initial = await closeTop();
  await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click(); await page.evaluate(() => window.__release());
  await expect(page.locator('.pv-moves button').first()).toBeVisible({ timeout: 20000 });
  expect(await closeTop()).toBeCloseTo(initial, 1);
  await closeTools(page); await expect(drawer).toBeHidden();
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400); await page.evaluate(() => { window.__threats = []; window.__letThrough = 3; });
  await control(page, 'Finish review').click(); await openTools(page); await expect(page.locator('.engine-status')).toHaveText('Paused'); await closeTools(page); await checking(page, 3);
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible(); await page.evaluate(() => window.__release()); await page.waitForTimeout(800); expect((await threatRows(page))[0].status).toBe('unfinished');
  await page.goBack(); await control(page, 'Finish review').click(); await checked(page); expect((await trace(page)).overlaps).toEqual([]);
});

test('a full disk during the threat check leaves the saved review alone', async ({ page }) => {
  await page.addInitScript(() => { const put = IDBObjectStore.prototype.put; window.__full = true; IDBObjectStore.prototype.put = function (...args) { if (args[0]?.format === 'linea-threat-record-1' && window.__full) throw new DOMException('Quota exceeded (test)', 'QuotaExceededError'); return put.apply(this, args); }; });
  await open(page, matePgn); await expect(panel(page)).toContainText('The threat check could not be saved.', { timeout: 45000 }); expect((await current(page))[0].status).toBe('complete'); expect(await threatRows(page)).toEqual([]);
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

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390]]) test(`what comes after the first look moves nothing at ${width}x${height}`, async ({ page }) => {
  await hold(page); await page.setViewportSize({ width, height }); await page.goto('/sample'); await workers(page, 1); await page.evaluate(() => { window.__letThrough = 12; }); await importText(page, longPgn); await showReview(page); await checking(page, 12);
  const measure = () => page.evaluate(() => ['.ov-table', '.ov-phase-quality', '.start-review'].map(name => Math.round(document.querySelector(name).getBoundingClientRect().top)));
  const running = await measure(); await control(page, 'Checking').click(); await expect(control(page, 'Finish review')).toBeVisible(); expect(await measure()).toEqual(running);
  await page.evaluate(() => window.__release()); await control(page, 'Finish review').click(); await checked(page); expect(await measure()).toEqual(running);
});
