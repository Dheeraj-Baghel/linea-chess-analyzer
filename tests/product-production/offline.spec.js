import { test, expect } from '@playwright/test';
import fs from 'node:fs/promises';
import { matePgn, importText, counter, moveNames, openMoves, openTools, reviewed } from '../browser/helpers.js';

test('production saved game reloads fully offline with pinned cached app and engine', async ({ page, context }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.addInitScript(() => { const Native = window.Worker; window.__offlineWorkers = 0; window.Worker = class extends Native { constructor(...args) { super(...args); if (/stockfish/.test(String(args[0]))) window.__offlineWorkers++; } }; }); // Engines only: the comments have a worker of their own.
  await page.goto('/sample'); await expect(page.getByRole('gridcell')).toHaveCount(64);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const manifest = await page.evaluate(async () => {
    const cachesList = (await caches.keys()).filter(name => name.startsWith('linea-offline-'));
    const cache = await caches.open(cachesList[0]); return { name: cachesList[0], paths: (await cache.keys()).map(request => new URL(request.url).pathname) };
  });
  expect(manifest.paths).toContain('/index.html'); expect(manifest.paths).toContain('/engine/stockfish-19-lite-single.wasm');
  await importText(page, matePgn);
  // The imported game is reviewed at once. Its labels are what must come back without a connection.
  await reviewed(page); await openMoves(page); await page.getByRole('button', { name: 'Last position (End)' }).click(); const labels = await moveNames(page); expect(labels.every(name => /, [A-Z][a-z]+$/.test(name))).toBe(true);
  await openTools(page);
  await page.getByRole('button', { name: 'Recent local games', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveText(/ready to reopen offline/);
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await expect.poll(() => page.evaluate(async () => { const request = indexedDB.open('linea-library'); return new Promise(resolve => { request.onsuccess = () => { const db = request.result, tx = db.transaction('reviews'); const rows = tx.objectStore('reviews').getAll(); tx.oncomplete = () => { resolve(rows.result.some(row => row.format === 'linea-review-record-1' && row.status === 'complete')); db.close(); }; }; }); })).toBe(true);
  await context.setOffline(true); await page.reload();
  await openMoves(page); await expect.poll(() => moveNames(page)).toEqual(labels); await expect(page.locator('.gr-card .gr-text')).toHaveText('Checkmate.', { timeout: 20000 });
  await expect(counter(page)).toHaveText('4'); await expect(page.getByRole('table', { name: 'Recorded game moves' })).toBeVisible();
  expect(await page.evaluate(() => window.__offlineWorkers)).toBe(0);
  // Explicit live search also starts offline from the exact cached worker/WASM.
  await page.getByRole('button', { name: 'First position (Home)', exact: true }).click(); await openTools(page); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click();
  await expect(page.locator('.engine-status')).toHaveText('Search complete', { timeout: 30000 });
  expect(await page.evaluate(() => window.__offlineWorkers)).toBe(1);
  await fs.mkdir('artifacts/testing/product-evolution/final', { recursive: true });
  await fs.writeFile('artifacts/testing/product-evolution/final/offline-cache.json', JSON.stringify({ manifest, savedGameReload: true, recomputationWorkers: 0, explicitOfflinePositionWorker: 1 }, null, 2));
  await page.screenshot({ path: 'artifacts/testing/product-evolution/final/offline-game.png', fullPage: true });
});
