import { test, expect } from '../browser/fixtures.js';
import fs from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { importText, matePgn, shortPgn, start, counter, originalPgn, advancedReview, closeTools } from '../browser/helpers.js';

const output = 'artifacts/testing/product-evolution/final/foundation';
test.beforeEach(async ({ page }) => {
  await fs.mkdir(output, { recursive: true });
  await page.addInitScript(() => {
    const Native = window.Worker; window.__productWorkers = [];
    window.Worker = class extends Native {
      constructor(...args) { super(...args); const entry = { commands: [], terminated: false }; window.__productWorkers.push(entry); this.productEntry = entry; }
      postMessage(value, ...rest) { this.productEntry.commands.push(String(value)); super.postMessage(value, ...rest); }
      terminate() { this.productEntry.terminated = true; super.terminate(); }
    };
  });
});
async function saved(page) {
  return page.evaluate(async () => {
    const { createLibrary } = await import('/src/library.js'); const library = createLibrary();
    try { return { games: await library.listGames(), reviews: await library.all('reviews'), drafts: await library.all('drafts') }; } finally { library.close(); }
  });
}

test('local game deletion and clear stop stale writes while preserving the open board', async ({ page }) => {
  await start(page); await importText(page, matePgn); await expect.poll(async () => (await saved(page)).games.length).toBe(1);
  await advancedReview(page); await page.getByRole('button', { name: 'Recent local games', exact: true }).click();
  await page.getByRole('button', { name: 'Delete saved Alice versus Bob', exact: true }).click();
  await page.getByRole('button', { name: 'Delete local data', exact: true }).click();
  await expect.poll(async () => (await saved(page)).games.length).toBe(0); expect((await saved(page)).reviews).toHaveLength(0);
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); await expect(counter(page)).toHaveText('1'); expect(await originalPgn(page)).toBe(matePgn);
  expect((await saved(page)).games).toHaveLength(0);
  await importText(page, shortPgn); await expect.poll(async () => (await saved(page)).games.length).toBe(1);
  await advancedReview(page); await page.getByRole('button', { name: 'Recent local games', exact: true }).click();
  await page.getByRole('button', { name: 'Clear game library', exact: true }).click(); await page.getByRole('button', { name: 'Delete local data', exact: true }).click();
  await expect.poll(async () => (await saved(page)).games.length).toBe(0);
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click(); expect(await originalPgn(page)).toBe(shortPgn);
});

test('real IndexedDB additive upgrade retains records and blocked upgrades explain recovery', async ({ page }) => {
  await start(page);
  const result = await page.evaluate(async pgn => {
    const [{ createLibrary }, { parseGame }] = await Promise.all([import('/src/library.js'), import('/src/chess.js')]);
    const name = 'linea-migration-test';
    const first = createLibrary({ name }); const record = await first.saveGame(parseGame(pgn)); first.close();
    const blocker = await new Promise((resolve, reject) => { const open = indexedDB.open(name, 1); open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
    const upgrade = createLibrary({ name, schemaVersion: 2 });
    let message = ''; try { await upgrade.ready(); } catch (error) { message = error.message; }
    blocker.close(); await upgrade.retry(); const restored = await upgrade.getGame(record.key); upgrade.close(); return { message, restored, original: record.originalPgn };
  }, matePgn);
  expect(result.message).toMatch(/blocked by another/); expect(result.restored.originalPgn).toBe(result.original);
});

test('back and forward restore different local games without overwriting original PGNs', async ({ page }) => {
  await start(page); await importText(page, matePgn); await expect.poll(async () => (await saved(page)).games.length).toBe(1);
  await expect(page).toHaveURL(/\/review\/[^?]+\?ply=\d+$/); const firstUrl = page.url();
  await importText(page, shortPgn); await expect.poll(async () => (await saved(page)).games.length).toBe(2);
  await expect.poll(() => page.url()).not.toBe(firstUrl);
  // Each import starts at home. Back visits that page before the previous game.
  await page.goBack(); await expect(page).toHaveURL(/\/$/);
  await page.goBack(); await expect(page).toHaveURL(firstUrl); await expect(page.getByRole('heading', { name: /Checkmate regression/ })).toBeVisible(); expect(await originalPgn(page)).toBe(matePgn);
  await page.goForward(); await expect(page).toHaveURL(/\/$/);
  await page.goForward(); await expect(page.getByRole('heading', { name: /Browser regression study/ })).toBeVisible(); expect(await originalPgn(page)).toBe(shortPgn);
});

test('unsupported exclusive ownership is explicit, not an uncontrolled second engine', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined }));
  await start(page); await importText(page, matePgn);
  await advancedReview(page); await page.getByRole('button', { name: 'Resume position analysis', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Web Locks' }).first()).toBeVisible(); await closeTools(page);
  expect(await page.evaluate(() => window.__productWorkers.length)).toBe(0); await expect(page.getByRole('gridcell')).toHaveCount(64);
});

test('native cross-tab job lock denies duplicate ownership even between searches', async ({ page, context }) => {
  await start(page);
  await page.evaluate(async () => { const { createEngineCoordinator } = await import('/src/engineCoordinator.js'); window.__heldCoordinator = createEngineCoordinator(); window.__heldClient = window.__heldCoordinator.createClient('position'); await window.__heldClient.ready; });
  const second = await context.newPage(); await second.goto('/');
  const message = await second.evaluate(async () => { const { createEngineCoordinator } = await import('/src/engineCoordinator.js'); const owner = createEngineCoordinator(); try { await owner.createClient('position').ready; return 'incorrectly acquired'; } catch (error) { return error.message; } finally { owner.dispose(); } });
  expect(message).toContain('Another Linea tab'); await page.evaluate(() => window.__heldCoordinator.dispose()); await second.close();
});

test('local library is accessible and fits desktop/phone without horizontal overflow', async ({ page }) => {
  await start(page); await importText(page, matePgn); await advancedReview(page); await page.getByRole('button', { name: 'Recent local games', exact: true }).click();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 }); await expect(page.getByRole('dialog')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    // Visibility precedes the end of the modal fade. Measure the final rendered colors.
    await page.getByRole('dialog').evaluate(async dialog => {
      const animations = dialog.closest('.modal-backdrop').getAnimations({ subtree: true });
      await Promise.allSettled(animations.filter(a => Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished));
    });
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(result.violations).toEqual([]);
    await fs.writeFile(`${output}/axe-library-${width}.json`, JSON.stringify(result, null, 2)); await page.screenshot({ path: `${output}/library-${width}.png`, fullPage: true });
  }
});
