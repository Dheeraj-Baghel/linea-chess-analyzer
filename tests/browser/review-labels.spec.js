import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { chart, clickMove, counter, importText, matePgn, moveNames, openMoves, overviewReview, reviewed, reviewPanel as panel, reviewStatus as status, scanned as complete, shortDeepCheck, showReview } from './helpers.js';

test.beforeEach(({ page }) => shortDeepCheck(page));

// Labels, the evaluation chart and the guided review, with the real engine.
const icons = page => page.locator('.gr-moves .move-icon'), card = page => page.locator('.gr-card'), heading = page => page.locator('.gr-card h3'), words = page => page.locator('.gr-card .gr-text');
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function review(page, pgn) { await page.goto('/sample'); await importText(page, pgn); await showReview(page); await complete(page); await reviewed(page); }
const guided = async (page, pgn) => { await review(page, pgn); await openMoves(page); };
// 47 moves, a decisive result, many kinds of label and a mate that is missed and found again.
const real = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '182588901895').pgn;
const comparison = readFileSync('tests/fixtures/review-comparison/linea-review-comparison-games.pgn', 'utf8').split(/\n(?=\[Event )/)[1].trim(); // 121 moves.

test('the best next move has a wider green arrow without a star badge', async ({ page }) => {
  await review(page, matePgn);
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  const hint = page.locator('.best-move-arrow[data-arrow-from="d8"][data-arrow-to="h4"]');
  await expect(hint.locator('line')).toHaveAttribute('stroke-width', '11');
  await expect(hint.locator('line')).toHaveAttribute('stroke', 'var(--success)');
  await expect(hint.locator('text, circle')).toHaveCount(0);
});

test('labels stand in the move list with words for screen readers, and survive a reload without the engine', async ({ page }) => {
  const workers = []; page.on('worker', worker => { if (/engine/.test(worker.url())) workers.push(worker.url()); });
  await guided(page, matePgn); await expect(icons(page)).toHaveCount(4);
  const labels = await moveNames(page); expect(labels[2]).toBe('Go to 2. g4, Blunder'); expect(labels[3]).toBe('Go to 2… Qh4#, Best'); for (const label of labels) expect(label).toMatch(/, (Brilliant|Great|Book|Forced|Best|Excellent|Good|Inaccuracy|Mistake|Miss|Blunder)$/);
  await page.waitForTimeout(1200); const count = workers.length; await page.reload(); await complete(page); await expect(icons(page)).toHaveCount(4); await expect.poll(() => moveNames(page)).toEqual(labels); expect(workers).toHaveLength(count); // It opens in the guided review, as it was left.
  const stored = await page.evaluate(async () => { const db = await new Promise(resolve => { const open = indexedDB.open('linea-library'); open.onsuccess = () => resolve(open.result); }); const rows = await new Promise(resolve => { const all = db.transaction('reviews').objectStore('reviews').getAll(); all.onsuccess = () => resolve(all.result); }); db.close(); return JSON.stringify(rows); });
  expect(stored).toContain('linea-review-record-1'); expect(stored).not.toMatch(/blunder|"label"|linea-grading|sentences/i); // Labels and comments are never stored.
});

test('changed limits regrade a saved review without the engine', async ({ page }) => {
  await guided(page, matePgn); const before = await moveNames(page); expect(before[0]).not.toContain('Blunder'); await page.waitForTimeout(1200);
  const workers = []; page.on('worker', worker => { if (/engine/.test(worker.url())) workers.push(worker.url()); });
  await page.route('**/src/review/grading/config.js*', async route => { const response = await route.fetch(); await route.fulfill({ response, body: (await response.text()).replace(/\["excellent", 3\]|\['excellent', 3\]/, "['blunder', 1000]") }); });
  await page.reload(); await complete(page); await openMoves(page); await expect(icons(page)).toHaveCount(4); const after = await moveNames(page);
  expect(after[2]).toContain('Blunder'); expect(after).not.toEqual(before); expect(after.filter(name => !/Blunder|Best|Book|Great/.test(name))).toEqual([]); expect(workers).toEqual([]);
});

test('labels and the chart grow while a review runs, and a paused one shows no invented label', async ({ page }) => {
  await page.goto('/sample'); await page.evaluate(() => localStorage.setItem('linea-review-workers', '1')); await importText(page, real);
  await expect.poll(async () => Number((await status(page).innerText()).match(/^(\d+)\//)?.[1] ?? 0), { timeout: 30000 }).toBeGreaterThanOrEqual(4); await status(page).click(); await expect(status(page)).toHaveText('Resume review');
  await openMoves(page); const labelled = await icons(page).count(); expect(labelled).toBeGreaterThanOrEqual(3); expect(labelled).toBeLessThan(54); await page.keyboard.press('End'); await expect(heading(page)).toHaveText('Awaiting review'); await expect(card(page)).toContainText('has not been reviewed yet'); await expect(page.locator('.board-feedback')).toHaveCount(0);
  await overviewReview(page); await status(page).click(); await complete(page); await openMoves(page); await expect(icons(page)).toHaveCount(54); await expect(heading(page)).toHaveAttribute('data-label', /\w/);
});

test('the chart follows the board, and the mouse and keyboard move through the game', async ({ page }) => {
  await review(page, matePgn); const slider = chart(page); await expect(slider).toHaveAttribute('aria-valuenow', '0'); await expect(slider).toHaveAttribute('aria-valuemax', '4');
  await slider.focus(); await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('1'); await page.keyboard.press('End'); await expect(counter(page)).toHaveText('4');
  await expect(slider).toHaveAttribute('aria-valuetext', '2… Qh4#, −M0'); await page.keyboard.press('ArrowLeft'); await expect(slider).toHaveAttribute('aria-valuetext', '2. g4, −M1');
  await page.keyboard.press('Home'); await expect(counter(page)).toHaveText('0'); const box = await slider.boundingBox();
  for (const ply of [3, 1, 4]) { await slider.click({ position: { x: Math.min(box.width - 2, box.width * ply / 4), y: 20 } }); await expect(counter(page)).toHaveText(String(ply)); await expect(slider).toHaveAttribute('aria-valuenow', String(ply)); }
  await openMoves(page); await page.locator('.gr-move.move-entry').nth(1).click(); await expect(slider).toHaveAttribute('aria-valuenow', '2'); // The move list moves the chart too.
});

test('a dot on the chart has the colour of the picture of its label, in both themes', async ({ page }) => {
  await review(page, real); expect(await page.locator('.review-dot').count()).toBeGreaterThan(3);
  for (const theme of ['light', 'dark']) {
    await page.evaluate(mode => { document.documentElement.dataset.theme = mode; }, theme);
    const wrong = await page.evaluate(async () => {
      const picture = async type => { const response = await fetch(`/icons/moves/${type}.${type === 'forced' ? 'svg' : 'png'}`), image = new Image(); image.src = URL.createObjectURL(await response.blob()); await image.decode(); const canvas = document.createElement('canvas'), side = canvas.width = canvas.height = 128, context = canvas.getContext('2d'); context.drawImage(image, 0, 0, side, side); const { data } = context.getImageData(0, 0, side, side), seen = {}; for (let at = 0; at < data.length; at += 4) if (data[at + 3] > 250) { const colour = `rgb(${data[at]}, ${data[at + 1]}, ${data[at + 2]})`; seen[colour] = (seen[colour] || 0) + 1; } return Object.entries(seen).sort((a, b) => b[1] - a[1])[0][0]; };
      const found = []; for (const type of ['brilliant', 'great', 'best', 'excellent', 'good', 'book', 'forced', 'inaccuracy', 'mistake', 'miss', 'blunder']) { const probe = document.createElement('i'); probe.style.background = `var(--icon-${type})`; document.body.append(probe); const mark = getComputedStyle(probe).backgroundColor, icon = await picture(type); probe.remove(); if (mark !== icon) found.push(`${type}: ${mark}, picture ${icon}`); for (const dot of document.querySelectorAll(`.review-dot[data-label="${type}"]`)) if (getComputedStyle(dot).backgroundColor !== icon) found.push(`dot ${type}`); }
      return found;
    });
    expect(wrong, theme).toEqual([]);
  }
});

test('a count in the overview goes to the moves behind it, one after the other', async ({ page }) => {
  await review(page, real); const counts = await page.locator('.ov-row').evaluateAll(rows => rows.map(row => [...row.querySelectorAll('.ov-count')].map(node => Number(node.textContent)))), total = counts.flat().reduce((a, b) => a + b, 0);
  await openMoves(page); const forced = (await moveNames(page)).filter(name => name.endsWith(', Forced')).length; expect(total + forced).toBe(54); await overviewReview(page); await page.keyboard.press('Home');
  const row = page.locator('.ov-row').filter({ has: page.locator('.ov-count:not(:disabled)') }).filter({ hasText: 'Best' }), many = row.locator('.ov-count').first(); await many.click(); await expect(heading(page)).toHaveText(/is the best move$/); const first = await counter(page).innerText(); await overviewReview(page); await many.click(); await expect(heading(page)).toHaveText(/is the best move$/); expect(Number(await counter(page).innerText())).toBeGreaterThan(Number(first));
});

test('the card, the board and the comment speak of the same move', async ({ page }) => {
  await guided(page, matePgn); await button(page, 'Go to 2. g4, Blunder').click(); await expect(heading(page)).toHaveText('g4 is a blunder');
  // The prompt must not give away the solution before the user asks.
  await expect(page.locator('[data-explanation-square], .coach-alternative, .coach-exact, [data-explanation-kind]')).toHaveCount(0);
  await expect(words(page)).toHaveText('Black can checkmate on the next move. Can you prevent it?');
  await expect(card(page)).not.toContainText('Qh4#');
  await button(page, 'Show solution').click();
  await expect(words(page)).toHaveText("Black can checkmate in one move: the queen checks, and the king's own pieces block its way out. The pawn could have blocked this check before moving. A different pawn move that lets the bishop out was much better.", { timeout: 20000 });
  await expect(words(page)).not.toHaveText(/[0-9+#=]|O-O/);
  await expect(card(page).locator('.coach-exact')).toHaveCount(0);
  await button(page, 'Explain').click();
  await expect(card(page).locator('.gr-explain > .coach-exact:first-child')).toContainText('Qh4#');
  await expect(card(page).locator('.coach-exact > span')).toHaveText('In moves');
  await button(page, 'Hide').click();
  await expect(card(page).locator('.coach-exact')).toHaveCount(0);
  await expect(card(page).locator('.gr-eval-box')).toHaveText('−M1');
  await expect(page.locator('.board-feedback [data-label="blunder"]')).toHaveCount(1); await expect(page.locator('[data-square="g4"]')).toHaveAttribute('aria-label', /, Blunder move/); await expect(page.locator('[data-explanation-kind="danger"][data-coach-arrow="move"][data-arrow-from="d8"][data-arrow-to="h4"]')).toHaveCount(1); await expect(page.locator('[data-explanation-square][data-tone="good"]')).toHaveCount(1);
  await button(page, 'Next').click(); await expect(heading(page)).toHaveText('Qh4# is the best move'); await expect(words(page)).toHaveText("Checkmate: Black's queen gives check along a diagonal, and the king's own pieces block its way out. This is called Fool’s mate.", { timeout: 20000 }); await expect(button(page, 'Next')).toBeDisabled(); await expect(page.locator('[data-explanation-square]')).toHaveCount(5);
  for (const sq of ['d1','f1','d2','e2']) await expect(page.locator(`[data-explanation-square="${sq}"][data-tone="key"]`)).toHaveCount(1);
  await expect(page.locator('[data-explanation-square="e1"][data-tone="danger"]')).toHaveCount(1);
  await expect(page.locator('[data-coach-arrow="line"][data-arrow-from="h4"][data-arrow-to="e1"]')).toHaveCount(1);
  await expect(page.locator('[data-tone="good"][data-explanation-square], [data-coach-arrow="move"]')).toHaveCount(0);
});

test('Explain shows both lines and plays them on the board; Escape and Back return to the move', async ({ page }) => {
  await guided(page, matePgn); await button(page, 'Go to 2. g4, Blunder').click(); await button(page, 'Explain').click(); await expect(card(page)).toContainText('What can follow: 2… Qh4#'); await expect(card(page)).toContainText('Better: 2. '); await expect(card(page)).not.toContainText(/Observable|How sure|Provisional|Coach level/);
  await button(page, 'Play reviewed line').click(); const line = page.getByRole('region', { name: 'Engine line' }); await expect(page.getByRole('heading', { name: 'Game Review', exact: true })).toBeVisible(); await expect(line).toHaveAttribute('data-line-step', '1'); await expect(counter(page)).toHaveText('1'); await expect(page.locator('.illustration-arrow')).toHaveCount(1);
  await expect(page.locator('[data-coach-arrow],[data-coach-shape],.coach-word')).toHaveCount(0);
  await page.keyboard.press('ArrowRight'); await expect(line).toHaveAttribute('data-line-step', '2'); await expect(page.locator('[data-square="h4"]')).toHaveAttribute('aria-label', /Black queen/); await button(page, 'Preferred alternative').click(); await expect(line).toHaveAttribute('data-line-step', '0'); await expect(page.locator('[data-square="g2"]')).toHaveAttribute('aria-label', /White pawn/);
  await button(page, 'Play the line').click(); await expect.poll(async () => Number(await line.getAttribute('data-line-step')), { timeout: 8000 }).toBeGreaterThanOrEqual(2); await button(page, 'Back to review').click(); await expect(heading(page)).toHaveText('g4 is a blunder'); await expect(counter(page)).toHaveText('3');
  await button(page, 'Explain').click(); await button(page, 'Play the better line').click(); await expect(button(page, 'Preferred alternative')).toHaveAttribute('aria-pressed', 'true'); await page.keyboard.press('Escape'); await expect(heading(page)).toHaveText('g4 is a blunder');
});

test('Try the better move, and a move of my own: each gets its label, and the game keeps its own', async ({ page }) => {
  await guided(page, matePgn); const before = await moveNames(page); await button(page, 'Go to 2. g4, Blunder').click(); await button(page, 'Show solution').click();
  const better = page.locator('.coach-alternative'), san = (await better.innerText()).match(/Try (\S+) instead/)[1]; await better.click();
  await expect(page.locator('.navigation-bar, .gr-stepper, .gr-transport, .review-panel-heading')).toHaveCount(0);
  await expect(page.locator('.review-back-bar h2')).toHaveText('Game Review');
  await expect(page.getByRole('heading', { name: 'Game Review', exact: true })).toBeVisible(); await expect(heading(page)).toHaveText(`${san} is the best move`, { timeout: 30000 }); await expect(words(page)).toHaveText(/\S/, { timeout: 20000 }); await expect(page.locator('.inline-line')).toContainText('2.');
  await expect(words(page)).not.toHaveText(/[0-9+#=]|O-O/);
  await button(page, 'Explain this move').click();
  await expect(card(page).locator('.gr-explain > .coach-exact:first-child')).not.toBeEmpty();
  await button(page, 'Return to game').click(); await expect(counter(page)).toHaveText('2'); expect(await moveNames(page)).toEqual(before);
  await clickMove(page, 'h2', 'h3'); await expect(heading(page)).toHaveText(/^h3 is /, { timeout: 30000 }); await expect(page.locator('.board-feedback')).toHaveCount(1); await button(page, 'Resume').click(); await expect(counter(page)).toHaveText('3'); await expect(page.locator('.inline-line')).toHaveCount(0); expect(await moveNames(page)).toEqual(before);
});

test('a line of my own comes back with the saved game and is searched only when asked', async ({ page }) => {
  const searches = () => page.evaluate(() => window.__goes); await page.addInitScript(() => { window.__goes = 0; const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (command, ...rest) { if (String(command).startsWith('go ')) window.__goes++; post.call(this, command, ...rest); }; });
  await guided(page, matePgn); await page.keyboard.press('Home'); await clickMove(page, 'd2', 'd4'); await expect(heading(page)).toHaveText(/^d4 is /, { timeout: 30000 }); await page.waitForTimeout(1200); await page.reload(); await expect(heading(page)).toHaveText('Move not reviewed'); await page.waitForTimeout(500); expect(await searches()).toBe(0);
  await button(page, 'Review this move').click(); await expect(heading(page)).toHaveText(/^d4 is /, { timeout: 30000 });
});

test('comments come from a worker: the page stays free while a whole game is stepped through', async ({ page }) => {
  test.setTimeout(120000); await guided(page, real); await page.keyboard.press('Home'); await page.evaluate(() => { window.__longest = 0; new PerformanceObserver(list => { for (const entry of list.getEntries()) window.__longest = Math.max(window.__longest, entry.duration); }).observe({ type: 'longtask' }); });
  for (let ply = 1; ply <= 54; ply++) { await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText(String(ply)); const san = (await page.locator('.gr-move.current').getAttribute('aria-label')).match(/\s(\S+),/)[1]; await expect(heading(page)).toHaveText(new RegExp(`^${san.replace(/[+*?.]/g, '\\$&')} is `)); if (ply % 6 === 0) await expect(words(page)).toHaveText(/\S/, { timeout: 20000 }); }
  const longest = await page.evaluate(() => Math.round(window.__longest)); test.info().annotations.push({ type: 'longest task', description: `${longest} ms` }); expect(longest).toBeLessThan(400);
});

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390]]) test(`the guided review fits at ${width}x${height} and is accessible in both themes`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await guided(page, matePgn); await button(page, 'Go to 2. g4, Blunder').click(); await expect(words(page)).toHaveText(/\S/, { timeout: 20000 });
  const check = async name => { for (const theme of ['light', 'dark']) { await page.evaluate(mode => { document.documentElement.dataset.theme = mode; }, theme); const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${name} ${theme}: ${item.id} ${item.nodes[0].target}`)).toEqual([]); } expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBeLessThanOrEqual(0); };
  await check('card'); await button(page, 'Explain').click(); await check('explain'); await button(page, 'Play reviewed line').click(); await check('line');
});

for (const [width, height] of [[1440, 900], [1280, 720], [390, 844], [320, 568], [844, 390]]) test(`the current move stays in view at ${width}x${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await guided(page, real); await page.locator('.gr-move.move-entry').nth(48).click(); await expect(chart(page)).toHaveAttribute('aria-valuenow', '49');
  // How far the current move sticks out of the list, above or below.
  const outside = () => page.evaluate(() => { const list = document.querySelector('.gr-moves').getBoundingClientRect(), move = document.querySelector('.gr-move.current').getBoundingClientRect(); return Math.round(Math.max(0, list.top - move.top, move.bottom - list.bottom)); });
  await expect.poll(outside).toBe(0); await page.waitForTimeout(1500); // The draft with the current move is saved after a pause.
  await page.reload(); await showReview(page); await complete(page); await expect(chart(page)).toHaveAttribute('aria-valuenow', '49'); await expect.poll(outside).toBe(0);
});

for (const [width, height] of [[1440, 900], [1280, 720]]) test(`a shorter move list follows only a visible current move at ${width}x${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await guided(page, real);
  await page.locator('.gr-move.move-entry').nth(48).click();
  await expect(chart(page)).toHaveAttribute('aria-valuenow', '49');
  const list = page.locator('.gr-moves');
  const frames = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await frames();
  const initial = await list.evaluate(view => {
    const row = view.querySelector('.current-row'), bottom = view.getBoundingClientRect().bottom;
    view.scrollTop += Math.ceil(row.getBoundingClientRect().bottom - bottom);
    return { height: view.clientHeight, gap: bottom - row.getBoundingClientRect().bottom };
  });
  expect(Math.abs(initial.gap)).toBeLessThanOrEqual(1);
  // Reproduce the height change without relying on the coach worker’s timing.
  await page.setViewportSize({ width, height: height - 120 });
  await expect.poll(() => list.evaluate(view => view.clientHeight)).toBeLessThan(initial.height);
  await expect.poll(() => list.evaluate(view => {
    const row = view.querySelector('.current-row').getBoundingClientRect(), box = view.getBoundingClientRect();
    return row.top >= box.top + 28 && row.bottom <= box.bottom;
  })).toBe(true);
  const shorter = await list.evaluate(view => {
    view.scrollTop = 0;
    return { height: view.clientHeight, hidden: view.querySelector('.current-row').getBoundingClientRect().top >= view.getBoundingClientRect().bottom };
  });
  expect(shorter.hidden).toBe(true);
  await page.setViewportSize({ width, height: height - 160 });
  await frames();
  expect(await list.evaluate(view => view.clientHeight)).toBeLessThan(shorter.height);
  expect(await list.evaluate(view => view.scrollTop)).toBe(0);
});

// The cause of a slow review, not its time: the app was drawn once for every finished position.
// A stand-in engine (which leaves the worker of the comments without an answer) answers at once, so many positions finish between two updates on any machine.
// Each answer is its own task, as from a real worker; otherwise React would join the updates itself.
test('a review draws the app a few times, not once for every position, and still saves them all', async ({ page }) => {
  await page.addInitScript(() => {
    window.__commits = 0; const hook = window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ??= { renderers: new Map(), supportsFiber: true, inject: () => 1, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, onScheduleFiberRoot() {} };
    hook.onCommitFiberRoot = () => { window.__commits++; };
    window.Worker = class extends EventTarget {
      postMessage(command) { const reply = typeof command !== 'string' ? null : command === 'uci' ? 'uciok' : command === 'isready' ? 'readyok' : command.startsWith('go ') ? 'info depth 12 seldepth 12 multipv 1 score cp 20 nodes 900 nps 900 time 1 pv a2a3 a7a6\nbestmove a2a3' : null; if (reply) { const { port1, port2 } = new MessageChannel(); port1.onmessage = () => { port1.close(); this.onmessage?.({ data: reply }); }; port2.postMessage(0); } }
      terminate() {}
    };
  });
  await page.goto('/sample'); await importText(page, comparison); await page.evaluate(() => { window.__commits = 0; }); await complete(page);
  const commits = await page.evaluate(() => window.__commits); test.info().annotations.push({ type: 'draws', description: String(commits) }); expect(commits).toBeGreaterThan(1); expect(commits).toBeLessThan(60); await openMoves(page); await expect(icons(page)).toHaveCount(121);
  await page.waitForTimeout(1200); await page.reload(); await complete(page); // Every position was saved, not only the drawn ones.
});

// Exercise the rarer diagrams with fixed reviewed moves. Real-engine tests
// above cover the complete trip from imported game through reveal and playback.
test('board fixture: fork, loose knight, pin and quiet control follow the same card and clear while waiting',async ({page})=>{
  await page.goto('/sample');
  const show=(index,options={})=>page.evaluate(async ([n,opts])=>{
    const {present}=await import('/tests/fixtures/coach-board.jsx'); present(n,opts);
  },[index,options]);
  const host=page.locator('#diagram-test');
  const mark=(square,tone)=>host.locator(`[data-explanation-square="${square}"][data-tone="${tone}"]`);
  const arrow=(type,from,to)=>host.locator(`[data-coach-arrow="${type}"][data-arrow-from="${from}"][data-arrow-to="${to}"]`);
  await show(8);
  await expect(host.locator('.gr-text')).toContainText('forks');
  await expect(mark('d3','key')).toBeVisible();
  for(const target of ['e1','f2']) {
    await expect(mark(target,'danger')).toBeVisible(); await expect(arrow('line','d3',target)).toBeVisible();
  }
  await expect(host.locator('[data-square="e1"]')).toHaveAttribute('aria-label',/coach: in danger/);
  await show(9,{waiting:true}); await expect(host.locator('.gr-waiting')).toHaveCount(1);
  await expect(host.locator('[data-explanation-square], [data-coach-arrow], [aria-label*="coach:"]')).toHaveCount(0);
  await expect(host.locator('.manual-arrow')).toHaveCount(1);
  await show(9,{flipped:true,theme:'walnut'}); await expect(mark('b4','danger')).toBeVisible();
  await expect(arrow('move','d2','b4')).toHaveAttribute('data-explanation-kind','danger');
  await expect(arrow('move','f6','e4')).toHaveAttribute('data-explanation-kind','good');
  await show(1,{theme:'sage'}); await expect(mark('f3','key')).toBeVisible();
  await expect(arrow('line','g4','d1')).toBeVisible();await expect(host.locator('[data-coach-arrow]')).toHaveCount(1);
  await expect(host.locator('.coach-grow')).toHaveCSS('animation-duration','0.25s');
  await show(10,{animation:false,theme:'slate'}); await expect(mark('f3','active')).toHaveCSS('animation-name','none');
  await expect(host.locator('[data-coach-shape="dot"]')).toHaveCount(2);
  await expect(host.locator('[data-coach-arrow]')).toHaveCount(0);
  await show(1,{animation:false});await expect(host.locator('.coach-grow')).toHaveCSS('animation-name','none');
});

test('board fixture: capture timing, neutral reply labels, mated king and separated recommendations',async ({page})=>{
  await page.goto('/sample');
  const show=index=>page.evaluate(async n=>{
    const {present}=await import('/tests/fixtures/coach-board.jsx');present(n,{animation:false});
  },index);
  const host=page.locator('#diagram-test');
  const square=s=>host.locator(`[data-square="${s}"]`);
  const arrow=(from,to)=>host.locator(`[data-coach-arrow="move"][data-arrow-from="${from}"][data-arrow-to="${to}"]`);
  await show(12);
  await expect(arrow('e5','d3')).toHaveAttribute('data-explanation-kind','good');
  await expect(square('e5')).toHaveAttribute('aria-label',/empty.*last move.*coach: better move/);
  await expect(square('d3').locator('.explanation-square')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await show(13); await expect(arrow('d1','d5')).toHaveAttribute('data-explanation-kind','danger');
  await expect(square('d5')).toHaveAttribute('aria-label',/coach: can be taken/);
  await show(14); await expect(arrow('e6','e1')).toHaveCount(1); await expect(arrow('e1','e6')).toHaveCount(1);
  // Compare the perpendicular coordinates of the shafts in the SVG viewBox.
  const lanes=await host.locator('[data-coach-arrow]').evaluateAll(arrows=>arrows.map(a=>a.transform.baseVal.consolidate().matrix.e));
  expect(Math.abs(lanes[0]-lanes[1])).toBeCloseTo(18);
  await show(15); await expect(square('e6')).toHaveAttribute('aria-label',/coach: can follow/);
  await expect(arrow('e6','g4').locator('title')).toHaveText('can follow');
  await show(16); await expect(square('b7')).toHaveAttribute('aria-label',/coach: will be taken/);
  await expect(host.locator('[data-coach-arrow][data-explanation-kind="danger"]')).toHaveCount(0);
  await show(17); await expect(square('h6').locator('[data-tone="danger"]')).toBeVisible();
  await show(18); await expect(square('f2')).toHaveAttribute('aria-label',/coach: will be taken/);
});

test('board fixture: pointing, leaving and Tab select only the linked man or idea without moving the board',async ({page})=>{
  await page.goto('/sample');
  const show=index=>page.evaluate(async n=>{const {present}=await import('/tests/fixtures/coach-board.jsx');present(n);},index);
  await show(1);
  const host=page.locator('#diagram-test'), prose=host.locator('.gr-text'), board=host.locator('.chessboard');
  const buttonFor=name=>prose.getByRole('button',{name,exact:true}).first();
  const knight=buttonFor('knight'),pin=buttonFor('pins');
  await expect(knight).toBeVisible();
  const snapshot=()=>host.evaluate(el=>{
    const rect=s=>{const {left,top,width,height}=el.querySelector(s).getBoundingClientRect();return [left,top,width,height];};
    return {board:rect('.chessboard'),comment:rect('.gr-text'),text:el.querySelector('.gr-text').textContent,
      men:[...el.querySelectorAll('[data-square] img')].map(img=>[img.closest('[data-square]').dataset.square,img.src]),
      move:[...el.querySelectorAll('.last-move')].map(cell=>cell.dataset.square),href:location.href};
  });
  await page.evaluate(()=>document.fonts.ready.then(()=>true));const start=await snapshot();
  await expect(knight).toHaveCSS('text-decoration-style','dotted');
  await knight.hover();await expect(knight).toHaveAttribute('aria-pressed','true');
  await expect(knight).toHaveCSS('text-decoration-style','solid');
  await expect(board.locator('[data-coach-focus="piece"]')).toHaveAttribute('data-explanation-square','f3');
  await expect(board.locator('[data-coach-arrow="line"]')).toHaveAttribute('data-coach-focus','faint');
  await expect(host.getByRole('status')).toHaveText('knight on the board: pinned');
  expect(await snapshot()).toEqual(start);
  await pin.hover();await expect(prose.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(board.locator('[data-coach-arrow="line"]')).toHaveAttribute('data-coach-focus','idea');
  await page.mouse.move(1,1);await expect(board.locator('[data-coach-focus]')).toHaveCount(0);
  await pin.focus();await page.keyboard.press('Tab');await expect(knight).toBeFocused();
  await expect(knight).toHaveAttribute('aria-pressed','true');await expect(knight).toHaveCSS('outline-style','solid');
  await page.keyboard.press('Escape');await expect(knight).toHaveAttribute('aria-pressed','false');
  await expect(board.locator('[data-coach-focus]')).toHaveCount(0);expect(await snapshot()).toEqual(start);
  await show(6);await buttonFor('castle').hover();
  await expect(board.locator('[data-explanation-square="f8"]')).toHaveCount(1);
  await expect(board.locator('[data-explanation-square="g7"]')).toHaveCount(0);
  await page.mouse.move(1,1);await expect(board.locator('[data-explanation-square="g7"]')).toHaveCount(1);
  await show(3);await buttonFor('would have avoided this').hover();
  await expect(board.locator('[data-coach-focus="idea"][data-coach-arrow="move"]')).toHaveCount(2);
  await expect(board.locator('.manual-arrow')).toHaveCount(1);
});

test('Left and Right still navigate while a coach word has focus',async ({page})=>{
  await guided(page,matePgn);await button(page,'Go to 2. g4, Blunder').click();await button(page,'Show solution').click();
  const first=words(page).locator('button.coach-word').first();await expect(first).toBeVisible();
  await first.focus();await page.keyboard.press('Tab');await expect(words(page).locator('button:focus')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('4');
  await expect(heading(page)).toHaveText('Qh4# is the best move');await expect(page.locator('[data-coach-focus]')).toHaveCount(0);
  await first.focus();await page.keyboard.press('Tab');await expect(words(page).locator('button:focus')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('ArrowLeft');await expect(counter(page)).toHaveText('3');await expect(heading(page)).toHaveText('g4 is a blunder');
});

test('board fixture: pending deeper lines and an identical replacement preserve the selected idea',async ({page})=>{
  await page.goto('/sample');
  const show=(index,refresh=false)=>page.evaluate(async ([index,refresh])=>{
    const {present}=await import('/tests/fixtures/coach-board.jsx');present(index,{refresh,animation:false});
  },[index,refresh]);
  await show(9);
  const host=page.locator('#diagram-test'),card=host.locator('.board-coach');
  const action=card.getByRole('button',{name:'Attacking',exact:true});
  await action.hover();await expect(action).toHaveAttribute('aria-pressed','true');
  const compare=card.getByRole('button',{name:'was much better',exact:true});
  await expect(host.locator('[data-arrow-from="d2"][data-coach-focus="faint"]')).toHaveCount(1);
  await expect(host.locator('[data-explanation-square="d2"][data-coach-focus="idea"]')).toHaveCount(1);
  await compare.hover();
  for(const pending of [true,false]) {
    await show(9,pending);await expect(card).toHaveAttribute('aria-busy',String(pending));
    await expect(compare).toHaveAttribute('aria-pressed','true');
    await expect(host.locator('[data-arrow-from="d2"][data-arrow-to="b4"][data-coach-focus="idea"]')).toHaveCount(1);
    await expect(host.locator('[data-arrow-from="f6"][data-arrow-to="e4"][data-coach-focus="idea"]')).toHaveCount(1);
  }
  await show(0);const take=card.getByRole('button',{name:'takes',exact:true});await take.hover();
  await expect(host.locator('[data-explanation-square="g7"][data-tone="active"]')).toHaveCount(1);
  await expect(host.locator('[data-arrow-from="g7"]')).toHaveAttribute('data-coach-focus','faint');
  await expect(card.getByRole('button',{name:'for free'})).toHaveCount(0);
});

test('board fixture: a deeper result cannot blink away a shown capture or its focused word',async ({page})=>{
  await page.goto('/sample');
  const show=(index,refresh=false)=>page.evaluate(async ([index,refresh])=>{
    const {present}=await import('/tests/fixtures/coach-board.jsx');present(index,{animation:false,refresh});
  },[index,refresh]);
  const host=page.locator('#diagram-test'),card=host.locator('.board-coach');
  const take=card.getByRole('button',{name:'take',exact:true});
  const takes=card.getByRole('button',{name:'takes',exact:true});
  // Find a point inside both words. The pointer must not travel through
  // another element when the old card is replaced under it.
  await show(0);await expect(takes).toBeVisible();
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const b=await takes.boundingBox();
  await show(13);await expect(take).toBeVisible();
  const a=await take.boundingBox();
  const left=Math.max(a.x,b.x),right=Math.min(a.x+a.width,b.x+b.width);
  const top=Math.max(a.y,b.y),bottom=Math.min(a.y+a.height,b.y+b.height);
  expect(right-left).toBeGreaterThan(4);expect(bottom-top).toBeGreaterThan(4);
  const x=Math.round((left+right)/2),y=Math.round((top+bottom)/2);
  await page.mouse.move(x,y);await expect(take).toHaveAttribute('aria-pressed','true');
  const prior=await take.elementHandle();
  for (const pending of [true,false]) {
    await show(13,pending);await expect(card).toHaveAttribute('aria-busy',String(pending));
    await expect(take).toHaveAttribute('aria-pressed','true');
    expect(await prior.evaluate(node=>node.isConnected)).toBe(true);
    await expect(host.locator('[data-coach-focus="idea"][data-arrow-from="d1"][data-arrow-to="d5"]')).toHaveCount(1);
  }
  await show(0);await expect(takes).toBeVisible();
  const resting=async()=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    await expect(takes).toHaveAttribute('aria-pressed','false');
    await expect(host.locator('.coach-word[aria-pressed="true"], [data-coach-focus]')).toHaveCount(0);
    await expect(host.locator('[data-explanation-square="h8"][data-tone="danger"]')).toHaveCount(1);
  };
  await resting();
  expect(await takes.evaluate((node,[x,y])=>document.elementFromPoint(x,y)===node,[x,y])).toBe(true);
  await page.mouse.move(x+1,y);
  await expect(takes).toHaveAttribute('aria-pressed','true');
  await expect(host.locator('[data-explanation-square="g7"][data-coach-focus="idea"]')).toHaveCount(1);
  await expect(host.locator('[data-arrow-from="g7"][data-coach-focus="faint"]')).toHaveCount(1);
  await expect(card.getByRole('button',{name:'for free'})).toHaveCount(0);
  await page.keyboard.press('Escape');await resting();
  await page.mouse.move(x,y);await resting();
  await page.mouse.move(5,5);await page.mouse.move(x,y);
  await expect(takes).toHaveAttribute('aria-pressed','true');
  await expect(host.locator('[data-explanation-square="g7"][data-coach-focus="idea"]')).toHaveCount(1);
});
