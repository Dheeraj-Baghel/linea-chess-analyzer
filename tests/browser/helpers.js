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

// Board tests work in guided review, where the move list lives (analysis page v3).
export async function start(page, { pause = true, guided = true } = {}) {
  await page.goto('/sample'); // Board-only tests enter the explicit illustrative study.
  await expect(page).toHaveTitle(/^Linea/);
  await expect(page.getByRole('link', { name: 'Linea chess analysis', exact: true })).toBeVisible();
  await expect(page.getByRole('gridcell')).toHaveCount(64);
  if (pause) await pauseEngine(page);
  else await resumeEngine(page); // Product rollout: live searches are deliberate.
  if (guided) await guidedReview(page);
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
export async function importText(page, text, type = 'PGN game', { guided = true } = {}) {
  await overviewReview(page);
  await openImport(page);
  const dialog = page.getByRole('dialog');
  if (type === 'FEN position') { await dialog.getByRole('button', { name: 'Game link / FEN', exact: true }).click(); }
  await dialog.getByRole('button', { name: type, exact: true }).first().click();
  await dialog.locator('#import-text').fill(text);
  if (type !== 'FEN position') await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w');
  await dialog.getByRole('button', { name: type === 'FEN position' ? 'Load position' : 'Load game', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(counter(page)).toHaveText('0');
  if (guided) await guidedReview(page);
}
// Opens the Analysis tools dialog (former "Advanced analysis & evidence" disclosure).
export async function advancedReview(page) { return openTools(page); }
export async function guidedReview(page) {
  const start = page.getByRole('button', { name: 'Start Game Review', exact: true });
  if (await start.isVisible()) await start.click();
}
// The "Reviewed" state is shown on the review overview only. From guided review,
// look at the overview and come back, so a test continues where it expects to be.
export async function reviewed(page, timeout = 40000) {
  const back = page.getByRole('button', { name: 'Back to Overview', exact: true }), wasGuided = await back.isVisible();
  if (wasGuided) await back.click();
  await expect(page.getByRole('button', { name: 'Reviewed', exact: true })).toBeVisible({ timeout });
  if (wasGuided) await guidedReview(page);
}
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
export function collectErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}
