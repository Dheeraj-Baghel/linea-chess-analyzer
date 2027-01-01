import { Chess } from 'chess.js';
import { expect } from '@playwright/test';

export const shortPgn = `[Event "Browser regression study"]
[White "Alice"]
[Black "Bob"]
[WhiteElo "1500"]
[BlackElo "1600"]
[Result "*"]
[TimeControl "300+3"]

1. e4 {[%clk 0:05:01]} e5 {[%clk 0:04:59]} 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5 *`;
export const matePgn = `[Event "Checkmate regression"]
[White "Alice"]
[Black "Bob"]
[Result "0-1"]

1. f3 e5 2. g4 Qh4# 0-1`;
export const square = (page, name) => page.locator(`[data-square="${name}"]`);
export const counter = page => page.locator('.move-counter strong');

// Board tests start with the recorded notation and no active search.
export async function start(page, { pause = true } = {}) {
  await page.goto('/sample'); // Board-only tests enter the explicit illustrative study.
  await expect(page).toHaveTitle(/^Linea/);
  await expect(page.getByRole('link', { name: 'Linea home', exact: true })).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(64);
  if (pause) await pauseEngine(page);
  else await resumeEngine(page); // Product rollout: live searches are deliberate.
}
// Analysis page v3: engine, quality, evidence and coaching live in the Analysis tools dialog.
export async function openTools(page) {
  if (await page.getByRole('dialog', { name: 'Analysis tools' }).isVisible()) return page.getByRole('dialog', { name: 'Analysis tools' });
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  return page.getByRole('dialog', { name: 'Analysis tools' });
}
// Board tools (annotation, copy, focus) moved into the Analysis tools dialog; open it first.
export async function tool(page, name) {
  const dialog = await openTools(page);
  return dialog.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });
}
export async function closeTools(page) {
  const dialog = page.getByRole('dialog', { name: 'Analysis tools' });
  if (await dialog.isVisible()) await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
}
export async function resumeEngine(page) {
  const dialog = await openTools(page), button = dialog.getByRole('button', { name: 'Resume position analysis', exact: true });
  if (await button.isVisible()) await button.click();
  await closeTools(page);
}
export async function pauseEngine(page) {
  const dialog = await openTools(page), button = dialog.getByRole('button', { name: 'Pause position analysis', exact: true });
  if (await button.isVisible()) await button.click();
  await closeTools(page);
}
// The redesigned review screen has no import button: an import starts from the
// header of the homepage ("Review my game") or of the games page ("Import game").
export async function openImport(page) {
  // An import passes the homepage. Its 3D board can use up the dialog's click budget on a
  // machine without a GPU, so take the supported reduced-motion path, as branch-review did.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const entry = page.getByRole('button', { name: /^(Import game|Review my game)$/ }).first(), back = page.getByRole('button', { name: /^← Back/ });
  // Wait for the page to render one of the two entry points before choosing (the
  // app shell loads as its own chunk since Phase 1F, shortly after the load event).
  await expect(entry.or(back).first()).toBeVisible();
  if (!(await entry.isVisible())) await back.click();
  await entry.click();
}
// Phase 1F: imports now start from the homepage or the games page, so the game
// in the workspace is not on screen while the import dialog is open. Checking
// that a failed or unfinished import left it alone therefore goes back to the
// workspace the way a player would (close the dialog, browser Back), checks the
// same move and source label as before, and reopens the dialog with its drafts
// and results retained so the test can continue.
export async function expectExistingGame(page, { ply = '28', badge = null } = {}) {
  const dialog = page.getByRole('dialog'), wasOpen = await dialog.isVisible();
  if (wasOpen) { await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0); }
  if (!(await counter(page).isVisible())) await page.goBack();
  await expect(counter(page)).toHaveText(ply);
  if (badge) await expect(page.locator('.sample-badge')).toHaveText(badge);
  if (wasOpen) await openImport(page);
}
export async function importText(page, text, type = 'PGN game') {
  await openImport(page);
  const dialog = page.getByRole('dialog');
  if (type === 'FEN position') { await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click(); }
  await dialog.getByRole('button', { name: type, exact: true }).first().click();
  await dialog.locator('#import-text').fill(text);
  if (type !== 'FEN position') await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w');
  await dialog.getByRole('button', { name: type === 'FEN position' ? 'Load position' : 'Load game', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  if (type !== 'FEN position') {
    const game = new Chess();
    game.loadPgn(text.trim());
    const moves = game.history({ verbose: true });
    await expect(counter(page)).toHaveText(String(moves.length));
    if (moves.length) {
      await expect(square(page, moves.at(-1).to)).toHaveClass(/last-move/);
      // Board interaction fixtures play from the initial position.
      await expect(page.locator('#analysis-board .navigation-bar')).toHaveCount(0);
      await page.keyboard.press('Home');
    }
  }
  await expect(counter(page)).toHaveText('0');
}
// Opens the Analysis tools dialog (former "Advanced analysis & evidence" disclosure).
export async function advancedReview(page) { return openTools(page); }
export async function overviewReview(page) {
  const back = page.getByRole('button', { name: 'Back to Overview', exact: true });
  if (await back.isVisible()) await back.click();
}
// Phase 1B: below 720px the header keeps one row, so Export lives under More actions.
export async function openExport(page) {
  const direct = page.getByRole('button', { name: 'Export', exact: true });
  if (await direct.isVisible()) { await direct.click(); return; }
  await page.getByRole('button', { name: 'More actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Export', exact: true }).click();
}
export async function currentFen(page) {
  await openExport(page);
  const dialog = page.getByRole('dialog');
  const value = await dialog.locator('#export-text').inputValue();
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
  return value;
}
export async function originalPgn(page) {
  await openExport(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Game PGN', exact: true }).click();
  const value = await dialog.locator('#export-text').inputValue();
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
  return value;
}
export async function clickMove(page, from, to) { await square(page, from).click(); await square(page, to).click(); }
export async function drag(page, from, to, button = 'left') {
  await page.locator('.chessboard').scrollIntoViewIfNeeded();
  const a = await square(page, from).boundingBox(), b = await square(page, to).boundingBox();
  if (!a || !b) throw new Error('Board squares are not visible');
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down({ button });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
  await page.mouse.up({ button });
}
// The review panel beside the board. Its overview has one button that says where the review stands and
// starts, pauses or goes on with it; `data-review` is the state of the first look at every move.
export const reviewPanel = page => page.getByRole('complementary', { name: 'Game review panel' });
export const reviewStatus = page => page.locator('.review-status button');
export const chart = page => page.getByRole('slider', { name: /^Game evaluation chart/ });
export const moveNames = page => page.locator('.gr-move.move-entry').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
export const scanned = page => expect(reviewPanel(page)).toHaveAttribute('data-review', 'complete', { timeout: 45000 });
export const reviewed = page => expect(page.locator('.review-panel')).toHaveAttribute('data-reviewed', 'true', { timeout: 60000 });
export const openMoves = async page => { const begin = page.getByRole('button', { name: 'Start Game Review', exact: true }); if (await begin.isVisible()) await begin.click(); await expect(page.locator('.gr-moves')).toBeVisible(); };
// On a phone the review is on a tab of its own. After a reload the page is there before its tabs, so wait for the board screen first.
export const showReview = async page => { await expect(page.locator('.workspace-topbar')).toBeVisible(); const tab = page.getByRole('navigation', { name: 'Analysis workspace views' }).getByRole('button', { name: 'Review', exact: true }); if (await tab.isVisible()) await tab.click(); };
// The deep check and the special searches with short searches, for tests that are about something else: the same stage, order
// and records, at depth 12. tests/browser/review-deep.spec.js uses the real depths.
export const shortDeepCheck = page => page.addInitScript(() => { const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (command, ...rest) { post.call(this, typeof command === 'string' ? command.replace(/^go depth (14|16|20) nodes [12]000000/, 'go depth 12 nodes 400000') : command, ...rest); }; });
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}
