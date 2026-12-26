// Development tool: performance measurements in a real browser (Chromium).
//
//   node scripts/perf-measure.mjs [--url http://127.0.0.1:4325] [--only load,engine]
//
// The engine probe imports LocalEngine from the development server.
import { chromium } from '@playwright/test';

const args = Object.fromEntries(process.argv.slice(2).reduce((out, value, index, all) => value.startsWith('--') ? [...out, [value.slice(2), all[index + 1]]] : out, []));
const base = args.url || 'http://127.0.0.1:4325', only = (args.only || 'load,engine').split(',');
const result = { url: base, measuredAt: new Date().toISOString() };
const browser = await chromium.launch();
result.browser = browser.version();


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


await browser.close();
console.log(JSON.stringify(result, null, 1));
