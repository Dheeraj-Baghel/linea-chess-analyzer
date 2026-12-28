import { test, expect } from './fixtures.js';
import { Chess } from 'chess.js';
import fs from 'node:fs/promises';
import { ENGINE_BUILD } from '../../src/engineBuild.js';
import { MAX_WORKERS } from '../../src/engineCoordinator.js';
import { collectErrors, counter, currentFen, importText, matePgn, originalPgn, shortPgn, start, advancedReview, resumeEngine, closeTools } from './helpers.js';

// These checks use the actual vendored Stockfish WASM, not canned UCI scores.
test('one shared position worker reports the pinned Stockfish 19 Lite UCI identity without cross-origin isolation', async ({ page }) => {
  const errors = collectErrors(page), assets = [];
  page.on('response', response => {
    if (response.url().includes('/engine/')) assets.push({ url: response.url(), status: response.status(), type: response.headers()['content-type'] });
  });
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.__nativeEngineIdentity = [];
    // Observe real worker events without substituting commands, options or scores.
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        super(url, options);
        const record = { url: String(url), identity: null, threadOption: null, searches: 0 };
        window.__nativeEngineIdentity.push(record);
        this.addEventListener('message', event => {
          for (const line of String(event.data).split('\n')) {
            if (line.startsWith('id name ')) record.identity = line.slice(8);
            if (line.startsWith('option name Threads ')) record.threadOption = line;
            if (line.startsWith('bestmove ')) record.searches++;
          }
        });
      }
    };
  });
  await start(page, { pause: false });
  await advancedReview(page);
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  await expect(page.locator('.engine-identity h3')).toContainText(ENGINE_BUILD.name);
  await expect(page.locator('.engine-identity h3')).toHaveAttribute('title', /19\.0\.1.*lite-single.*one thread/);
  await page.getByRole('button', { name: 'Pause position analysis', exact: true }).click();
  // Position analysis has one worker. The game that is opened next is reviewed at once, with workers of its own.
  expect(await page.evaluate(() => window.__nativeEngineIdentity.length)).toBe(1);
  await closeTools(page); await importText(page, matePgn);
  await resumeEngine(page); await advancedReview(page); await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 }); await closeTools(page);
  const native = await page.evaluate(() => ({ engines: window.__nativeEngineIdentity, crossOriginIsolated }));
  expect(native.crossOriginIsolated).toBe(false);
  expect(native.engines.length).toBeLessThanOrEqual(MAX_WORKERS); expect(native.engines[0].searches).toBeGreaterThan(1); // The first one is shared: it searched before and after the import.
  for (const engine of native.engines) {
    expect(engine.url).toBe(ENGINE_BUILD.workerUrl);
    if (!engine.identity) continue; // Stopped by live analysis before it had loaded.
    expect(engine.identity).toBe(ENGINE_BUILD.uciName);
    expect(engine.threadOption).toMatch(/default 1 min 1 max 1$/);
  }
  expect(assets.some(asset => asset.url.endsWith(ENGINE_BUILD.wasmUrl) && asset.type.startsWith('application/wasm') && asset.status === 200)).toBe(true);
  expect(assets.every(asset => !asset.url.includes('stockfish-18'))).toBe(true);
  expect(await originalPgn(page)).toBe(matePgn);
  expect(errors).toEqual([]);
  await fs.mkdir('artifacts/testing/stockfish19', { recursive: true });
  await fs.mkdir('artifacts/screenshots/stockfish19', { recursive: true });
  await fs.writeFile('artifacts/testing/stockfish19/native-identity.json', JSON.stringify({ build: ENGINE_BUILD, native, assets }, null, 2));
  await advancedReview(page); await page.locator('.engine-card').screenshot({ path: 'artifacts/screenshots/stockfish19/engine-panel.png' });
});

test('real Stockfish evaluates, supports 3 candidate lines, pause/resume and separate engine arrows', async ({ page }) => {
  const errors = collectErrors(page); await start(page, { pause: false });
  await advancedReview(page);
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  await page.getByRole('combobox', { name: 'Number of candidate lines', exact: true }).selectOption('3');
  await expect(page.locator('.candidate-line')).toHaveCount(3, { timeout: 20000 });
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 20000 });
  await page.getByRole('checkbox', { name: 'Candidates', exact: true }).check(); await expect(page.locator('.engine-arrow')).toHaveCount(3);
  await page.getByRole('checkbox', { name: 'Best-move arrow', exact: true }).uncheck(); await expect(page.locator('.engine-arrow')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Best-move arrow', exact: true }).check();
  await page.getByRole('button', { name: 'Pause position analysis', exact: true }).click();
  await expect(page.locator('.engine-status')).toHaveText('Paused');
  await closeTools(page); await page.keyboard.press('ArrowRight');
  await advancedReview(page); await expect(page.locator('.engine-evaluation strong')).toHaveText('—'); await expect(page.locator('.engine-arrow')).toHaveCount(0);
  await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click();
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 20000 });
  await expect(page.locator('.engine-arrow')).toHaveCount(3);
  await page.getByRole('button', { name: 'Pause position analysis', exact: true }).click();
  const prefix = Number(await counter(page).innerText());
  await closeTools(page); const original = await originalPgn(page), recorded = new Chess();
  recorded.loadPgn(original);
  // MultiPV rank is not a promise of divergence. The historical failing trace
  // chose 15...c5, exactly the recorded move, so normal navigation was correct.
  const expected = new Chess(await currentFen(page)); await advancedReview(page);
  const candidates = page.locator('.candidate-line .pv-moves button:first-child');
  const moves = (await candidates.allTextContents()).map(text => text.replace(/^\d+[.\u2026]\s*/, ''));
  const alternative = moves.findIndex(san => san !== recorded.history()[prefix]);
  expect(alternative).toBeGreaterThanOrEqual(0);
  expected.move(moves[alternative]);
  await candidates.nth(alternative).click();
  await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toBeVisible();
  expect(Number(await counter(page).innerText())).toBe(1);
  await expect(page.locator('.inline-line')).toBeVisible();
  expect(await currentFen(page)).toBe(expected.fen());
  expect(await originalPgn(page)).toBe(original);
  await page.getByRole('button', { name: 'Return to game', exact: true }).click();
  await expect(counter(page)).toHaveText(String(prefix));
  expect(prefix).toBeGreaterThan(0); expect(errors).toEqual([]);
});

test('an actual engine candidate matching the recorded move navigates the mainline without a false variation', async ({ page }) => {
  await start(page); await importText(page, '1. e4 *');
  await expect(page.locator('.navigation-bar')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft'); await expect(counter(page)).toHaveText('0');
  await resumeEngine(page);
  await advancedReview(page);
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  await page.getByRole('button', { name: 'Pause position analysis', exact: true }).click();
  const candidate = page.locator('.candidate-line .pv-moves button').first();
  const san = (await candidate.innerText()).replace(/^\d+[.\u2026]\s*/, '');
  const original = `1. ${san} *`, expected = new Chess();
  expected.move(san);
  // Same initial position/settings reuse the real computed candidate while
  // paused. No UCI result or chess move is fabricated by this regression.
  await closeTools(page); await importText(page, original);
  await expect(page.locator('.navigation-bar')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft'); await expect(counter(page)).toHaveText('0');
  await advancedReview(page);
  await expect(candidate).toHaveText(`1.${san}`);
  await candidate.click();
  await expect(counter(page)).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toHaveCount(0);
  expect(await currentFen(page)).toBe(expected.fen());
  expect(await originalPgn(page)).toBe(original);
});

test('real engine remains responsive through rapid navigation and keeps score bound to the current position', async ({ page }) => {
  const errors = collectErrors(page); await start(page, { pause: false });
  await importText(page, shortPgn);
  await expect(page.locator('.navigation-bar')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft'); await expect(counter(page)).toHaveText('0');
  await resumeEngine(page);
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await expect(counter(page)).toHaveText('3');
  await advancedReview(page);
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  await closeTools(page); const fen = await currentFen(page), chess = new Chess(fen); await advancedReview(page);
  const suggestion = page.locator('.candidate-line').first().getByRole('button').first();
  const text = await suggestion.innerText();
  expect(chess.turn()).toBe('b');
  chess.move(text.replace(/^\d+[.\u2026]\s*/, ''));
  await suggestion.click();
  expect(await currentFen(page)).toBe(chess.fen());
  expect(await originalPgn(page)).toBe(shortPgn);
  await expect(page.locator('.engine-error')).toHaveCount(0); expect(errors).toEqual([]);
});

for (const asset of ['js', 'wasm']) test(`real local engine ${asset} transport failure is explained and retry restores analysis without losing the board`, async ({ page }) => {
  // Fail only the transport fetch; never synthesize an engine result.
  const resource = `**${asset === 'js' ? ENGINE_BUILD.workerUrl : ENGINE_BUILD.wasmUrl}*`;
  await page.route(resource, route => route.abort());
  await page.goto('/sample'); await expect(page.getByRole('gridcell')).toHaveCount(64);
  await resumeEngine(page); await advancedReview(page);
  await expect(page.locator('.engine-status')).toHaveText('Unavailable', { timeout: 40000 });
  await closeTools(page); await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('29');
  await advancedReview(page); await page.unroute(resource); await page.getByRole('button', { name: 'Retry engine', exact: true }).click();
  await advancedReview(page);
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  await expect(page.locator('.engine-error')).toHaveCount(0); await expect(counter(page)).toHaveText('29');
});
