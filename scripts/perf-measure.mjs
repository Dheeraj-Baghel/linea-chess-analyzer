// Development tool: performance measurements in a real browser (Chromium).
//
//   node scripts/perf-measure.mjs [--url http://127.0.0.1:4325] [--only load,engine,review,cancel]
//
// --url is a running Linea server. The `engine` and `cancel` parts import the
// app's own modules from /src and therefore need the development server; `load`
// and `review` also work against a production preview (npm run build && npm run
// preview). Nothing is mocked: the engine is the shipped Stockfish build.
// Run it on an otherwise idle machine: review searches are limited by time.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const args = Object.fromEntries(process.argv.slice(2).reduce((out, value, index, all) => value.startsWith('--') ? [...out, [value.slice(2), all[index + 1]]] : out, []));
const base = args.url || 'http://127.0.0.1:4325', only = (args.only || 'load,engine,review,cancel').split(',');
const round = value => Math.round(value * 10) / 10;
const stats = values => { const sorted = [...values].sort((a, b) => a - b); return { count: sorted.length, mean: round(sorted.reduce((a, b) => a + b, 0) / sorted.length), median: round(sorted[Math.floor(sorted.length / 2)]), p95: round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]), max: round(sorted.at(-1)) }; };
// The longest game of the comparison set: 99 plies.
const pgn = readFileSync(new URL('../tests/fixtures/review-comparison/linea-review-comparison-games.pgn', import.meta.url), 'utf8').split(/\n(?=\[Event )/)[0].trim();
const result = { url: base, measuredAt: new Date().toISOString() };
const browser = await chromium.launch();
result.browser = browser.version();

const countWorkers = () => {
  const Native = window.Worker; window.__workers = [];
  window.Worker = class extends Native {
    constructor(...rest) { super(...rest); this.entry = { url: String(rest[0]), commands: [], terminated: false }; window.__workers.push(this.entry); }
    postMessage(value, ...rest) { this.entry.commands.push(String(value)); super.postMessage(value, ...rest); }
    terminate() { this.entry.terminated = true; super.terminate(); }
  };
};
const heap = async page => { const session = await page.context().newCDPSession(page); await session.send('Performance.enable'); await session.send('HeapProfiler.collectGarbage'); const { metrics } = await session.send('Performance.getMetrics'); await session.detach(); const read = name => metrics.find(metric => metric.name === name)?.value; return { jsHeapMb: round(read('JSHeapUsedSize') / 1048576), domNodes: read('Nodes'), listeners: read('JSEventListeners') }; };

if (only.includes('load')) {
  result.load = {};
  for (const route of ['/', '/sample']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
    await page.goto(base + route, { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    result.load[route] = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0], resources = performance.getEntriesByType('resource');
      const scripts = resources.filter(entry => entry.initiatorType === 'script' || /\.m?js(\?|$)/.test(entry.name));
      const paint = performance.getEntriesByType('paint').find(entry => entry.name === 'first-contentful-paint');
      return {
        domContentLoadedMs: Math.round(navigation.domContentLoadedEventEnd), loadMs: Math.round(navigation.loadEventEnd), firstContentfulPaintMs: paint ? Math.round(paint.startTime) : null,
        requests: resources.length + 1, transferKb: Math.round((resources.reduce((total, entry) => total + (entry.transferSize || 0), 0) + (navigation.transferSize || 0)) / 1024),
        scriptKb: Math.round(scripts.reduce((total, entry) => total + (entry.transferSize || 0), 0) / 1024),
        heroModuleLoaded: resources.some(entry => entry.name.includes('HeroChessScene')), engineFiles: resources.filter(entry => entry.name.includes('stockfish')).map(entry => entry.name.split('/').pop()),
      };
    });
    await context.close();
  }
}

if (only.includes('engine')) {
  const context = await browser.newContext(), page = await context.newPage();
  await page.goto(`${base}/sample`); await page.waitForSelector('[role=gridcell]');
  result.engine = await page.evaluate(async () => {
    const { LocalEngine } = await import('/src/engine.js');
    const start = async () => { const began = performance.now(), engine = new LocalEngine(); await engine.ready; return { engine, ms: Math.round(performance.now() - began) }; };
    const cold = await start(); cold.engine.dispose();
    const warm = await start();
    const began = performance.now();
    const search = await warm.engine.analyze({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', depth: 16, ms: 1100, fresh: true });
    const searchMs = Math.round(performance.now() - began);
    warm.engine.dispose();
    return { coldStartMs: cold.ms, warmStartMs: warm.ms, startPosition: { targetDepth: 16, budgetMs: 1100, reachedDepth: search.lines[0].depth, elapsedMs: searchMs, nodesPerSecond: search.nps } };
  });
  await context.close();
}

if (only.includes('review')) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  await page.addInitScript(countWorkers);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/`);
  const before = await heap(page);
  await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click();
  await dialog.locator('#import-text').fill(pgn);
  await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w');
  const began = Date.now();
  await dialog.getByRole('button', { name: 'Load game', exact: true }).click();
  const stored = () => page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => { const request = indexedDB.open('linea-library'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try { return await new Promise((resolve, reject) => { const request = db.transaction('reviews').objectStore('reviews').getAll(); request.onsuccess = () => resolve(request.result[0]?.snapshot || null); request.onerror = () => reject(request.error); }); } finally { db.close(); }
  });
  let snapshot = null;
  while (Date.now() - began < 600000) { snapshot = await stored(); if (snapshot?.generation.status === 'completed') break; await page.waitForTimeout(500); }
  if (snapshot?.generation.status !== 'completed') throw new Error('The review did not complete within ten minutes.');
  const reviewMs = Date.now() - began, plies = snapshot.generation.game.plies;
  const depths = Object.values(snapshot.positions).filter(item => item.source === 'engine').map(item => item.depth);
  const after = await heap(page);
  const workers = await page.evaluate(() => window.__workers.map(worker => ({ url: worker.url.split('/').pop(), terminated: worker.terminated, searches: worker.commands.filter(command => command.startsWith('go ')).length })));
  // Step through the whole game in guided review and time each step to the next painted frame.
  const start = page.getByRole('button', { name: 'Start Game Review', exact: true });
  if (await start.isVisible()) await start.click();
  await page.keyboard.press('Home');
  await page.waitForTimeout(500);
  const steps = await page.evaluate(async count => {
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const long = []; const observer = new PerformanceObserver(list => { for (const entry of list.getEntries()) long.push(entry.duration); });
    try { observer.observe({ entryTypes: ['longtask'] }); } catch { /* not supported */ }
    const times = [];
    for (let index = 0; index < count; index++) {
      const began = performance.now();
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await frame(); times.push(performance.now() - began);
    }
    observer.disconnect();
    return { times, longTasks: long.length, longestTaskMs: long.length ? Math.round(Math.max(...long)) : 0 };
  }, plies);
  const counter = await page.locator('.move-counter strong').first().textContent().catch(() => null);
  const end = await heap(page);
  result.review = {
    plies, quality: snapshot.generation.policy.id, reviewSeconds: round(reviewMs / 1000), msPerPly: Math.round(reviewMs / plies),
    positionDepth: { median: stats(depths).median, lowest: Math.min(...depths), target: snapshot.generation.policy.targetDepth }, movesVerified: Object.keys(snapshot.rechecks || {}).length,
    workers, heapBeforeImport: before, heapAfterReview: after, heapAfterSteppingThroughGame: end,
    // Two animation frames are about 33 ms at 60 Hz: that is the floor of this measurement.
    stepToNextFrameMs: stats(steps.times), stepsReachedPly: counter, longTasksWhileStepping: steps.longTasks, longestTaskMs: steps.longestTaskMs,
  };
  await context.close();
}

if (only.includes('cancel')) {
  const context = await browser.newContext(), page = await context.newPage();
  await page.addInitScript(countWorkers);
  await page.goto(`${base}/sample`); await page.waitForSelector('[role=gridcell]');
  result.cancel = await page.evaluate(async text => {
    const [{ createReviewSession }, { parseGame }] = await Promise.all([import('/src/reviewSession.js'), import('/src/chess.js')]);
    const session = createReviewSession(), game = parseGame(text);
    const reached = count => new Promise(resolve => { const check = () => { if (session.getSnapshot().done >= count || session.getSnapshot().error) { unsubscribe(); resolve(); } }; const unsubscribe = session.subscribe(check); check(); });
    session.setGame(game); session.setQuality('deeper');
    session.start(); await reached(4);
    const stopped = session.getSnapshot(), commandsBefore = window.__workers.at(-1).commands.length;
    const began = performance.now(); session.stop();
    const stopMs = performance.now() - began, paused = session.getSnapshot();
    await new Promise(resolve => setTimeout(resolve, 3000));
    // Anything the engine was told after the stop, other than the stop itself, would be wasted work.
    const afterStop = window.__workers.at(-1).commands.slice(commandsBefore).filter(command => command.startsWith('go '));
    const resumeBegan = performance.now(), searchesBefore = window.__workers.flatMap(worker => worker.commands).filter(command => command.startsWith('position ')).length;
    session.resume(); await reached(stopped.done + 2);
    const resumed = session.getSnapshot();
    const repeated = window.__workers.flatMap(worker => worker.commands).filter(command => command.startsWith('position ')).slice(searchesBefore).filter(command => (command.split(' moves ')[1] || '').split(' ').filter(Boolean).length < stopped.done).length;
    session.dispose();
    return {
      quality: 'deeper', reviewedBeforeStop: stopped.done, stopCallMs: Math.round(stopMs * 100) / 100, statusAfterStop: paused.generation.status, runningAfterStop: paused.running,
      searchesStartedAfterStop: afterStop.length, msFromResumeToTwoMoreMoves: Math.round(performance.now() - resumeBegan), sameGeneration: resumed.generation.id === stopped.generation.id,
      earlierRecordsUnchanged: JSON.stringify(resumed.records[1]) === JSON.stringify(stopped.records[1]) && JSON.stringify(resumed.records[stopped.done]) === JSON.stringify(stopped.records[stopped.done]),
      searchesOfAlreadyReviewedPositionsAfterResume: repeated, error: resumed.error || null,
      workers: window.__workers.map(worker => ({ terminated: worker.terminated, searches: worker.commands.filter(command => command.startsWith('go ')).length })),
    };
  }, pgn);
  await context.close();
}

await browser.close();
console.log(JSON.stringify(result, null, 1));
