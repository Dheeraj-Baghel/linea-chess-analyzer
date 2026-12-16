import { test, expect } from '../browser/fixtures.js';
import { counter, square } from '../browser/helpers.js';

// Phase 1D: the review experience on a phone, with the shipped engine.
// Audit 13 (the explanation is on another tab) and audit 16 (returning from a variation).
test.use({ reducedMotion: 'reduce', hasTouch: true, viewport: { width: 390, height: 844 } });
const study = '[Event "Phone coaching"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40"]\n[Result "*"]\n\n40. h4 Rxd4 41. Kg2 Rd2 *';
const tabs = page => page.getByRole('navigation', { name: 'Analysis workspace views' });
const coach = page => page.getByRole('region', { name: 'Current move coaching' });
async function reviewedOnPhone(page) {
  await page.goto('/'); await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click(); await dialog.locator('#import-text').fill(study);
  await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w'); await dialog.getByRole('button', { name: 'Load game', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await tabs(page).getByRole('button', { name: 'Review' }).click();
  await expect(page.getByRole('button', { name: 'Reviewed', exact: true })).toBeVisible({ timeout: 45000 });
  await page.getByRole('button', { name: 'Start Game Review', exact: true }).click();
  await tabs(page).getByRole('button', { name: 'Board' }).click();
  await page.getByRole('button', { name: 'First position (Home)', exact: true }).click();
}
const next = page => page.getByRole('button', { name: 'Next move (Right arrow)', exact: true }).click();

test('audit 13: the verdict and a short reason stay with the board, and a mistake never shows its answer early', async ({ page }) => {
  await reviewedOnPhone(page);
  await expect(coach(page)).toHaveCount(0); // The starting position has no move to judge.
  await next(page); await expect(counter(page)).toHaveText('1');
  await expect(coach(page).getByRole('heading')).toHaveText(/^h4 is a (mistake|blunder)$/);
  // The board, the transport and the strip are on one screen.
  const box = await coach(page).boundingBox(), board = await page.locator('.chessboard').boundingBox(), transport = await page.locator('.navigation-bar').boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(board.y + board.height); expect(box.y + box.height).toBeLessThanOrEqual(844); expect(transport.y + transport.height).toBeLessThanOrEqual(844);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  // An unsolved exercise: the question, not the answer; no arrows or marks on the board.
  await expect(coach(page)).toContainText('Can you find a stronger move?');
  await expect(coach(page)).not.toContainText(/N[a-h][1-8]|knight goes to|Nf3|Nb5|Nc6|Ne2|Nb3|Nc2|Nf5|Ne6/);
  await expect(page.locator('[data-explanation-square], .illustration-arrow')).toHaveCount(0);
  for (const button of await coach(page).getByRole('button').all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  // A good move shows its reason, and the full explanation is one tap away.
  await next(page); await expect(coach(page).getByRole('heading')).toHaveText(/^Rxd4 is /);
  await expect(coach(page).getByRole('button', { name: 'Try this position again' })).toHaveCount(0);
  await coach(page).getByRole('button', { name: 'Full explanation', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Guided game review' })).toBeVisible(); await expect(tabs(page).getByRole('button', { name: 'Review' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.guided-review .coach-stage .commentary-box h3')).toHaveText(/^Rxd4 is /);
  await expect(counter(page)).toBeHidden(); // The board tab is hidden; its position is kept.
  await tabs(page).getByRole('button', { name: 'Board' }).click(); await expect(counter(page)).toHaveText('2');
});

test('audit 13: Try this position again starts the exercise from the board', async ({ page }) => {
  await reviewedOnPhone(page); await next(page);
  await coach(page).getByRole('button', { name: 'Try this position again' }).click();
  const retry = page.getByRole('region', { name: 'Try this position again' });
  await expect(retry.locator('h3')).toHaveText('Your move'); await expect(coach(page)).toHaveCount(0);
  await expect(square(page, 'h2')).toHaveAttribute('aria-label', /White pawn/); await expect(counter(page)).toHaveText('0');
  await square(page, 'h2').tap(); await square(page, 'h4').tap();
  await expect(retry.locator('h3')).toHaveText('That is the move from the game');
  await retry.getByRole('button', { name: 'Back to the review' }).click();
  await expect(retry).toHaveCount(0); await expect(coach(page).getByRole('heading')).toHaveText(/^h4 is /);
});

test('audit 16: Return to game sits beside the branch feedback and restores the game, move and review', async ({ page }) => {
  await reviewedOnPhone(page); await next(page); await expect(counter(page)).toHaveText('1');
  const before = await page.evaluate(() => [...document.querySelectorAll('[data-square]')].map(node => node.getAttribute('aria-label')).join('|'));
  await square(page, 'g8').tap(); await square(page, 'h8').tap();
  const feedback = page.getByRole('region', { name: 'Variation move feedback' });
  await expect(feedback).toBeVisible(); await expect(coach(page)).toHaveCount(0);
  const back = feedback.getByRole('button', { name: 'Return to game', exact: true });
  await expect(back).toBeVisible(); await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toHaveCount(1);
  const box = await back.boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.x + box.width).toBeLessThanOrEqual(390); expect(box.y + box.height).toBeLessThanOrEqual(844);
  await expect(feedback.locator('[data-feedback-type]')).not.toHaveAttribute('data-feedback-type', '', { timeout: 30000 });
  await back.click();
  await expect(feedback).toHaveCount(0); await expect(counter(page)).toHaveText('1');
  expect(await page.evaluate(() => [...document.querySelectorAll('[data-square]')].map(node => node.getAttribute('aria-label')).join('|'))).toBe(before);
  await expect(coach(page).getByRole('heading')).toHaveText(/^h4 is /);
  // The review of the game itself is untouched.
  await tabs(page).getByRole('button', { name: 'Review' }).click(); await page.getByRole('button', { name: 'Back to Overview', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reviewed', exact: true })).toBeVisible();
  // At 320px the action still fits.
  await tabs(page).getByRole('button', { name: 'Board' }).click(); await page.setViewportSize({ width: 320, height: 568 });
  await square(page, 'g8').tap(); await square(page, 'h8').tap();
  const narrow = await feedback.getByRole('button', { name: 'Return to game', exact: true }).boundingBox();
  expect(narrow.x).toBeGreaterThanOrEqual(0); expect(narrow.x + narrow.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('audit 16: New analysis explains itself and offers a separate route to another import', async ({ page }) => {
  await reviewedOnPhone(page);
  await page.getByRole('button', { name: 'More actions', exact: true }).click(); await page.getByRole('menuitem', { name: 'New analysis' }).click();
  const confirm = page.getByRole('dialog', { name: 'Start a new analysis?' });
  await expect(confirm.getByRole('button')).toHaveText(['', 'Keep current analysis', 'Import another game', 'Create new analysis']);
  await confirm.getByRole('button', { name: 'Import another game', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Bring your games.' })).toBeVisible();
  // Closing the import keeps the current game.
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(square(page, 'd4')).toHaveAttribute('aria-label', /White knight/);
});
