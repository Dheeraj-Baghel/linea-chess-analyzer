import { test, expect } from '../browser/fixtures.js';
import { importText, square } from '../browser/helpers.js';

// Phase 1D: the review experience on a phone, with the shipped engine.
// Audit 13 (the explanation is on another tab) and audit 16 (returning from a variation).
test.use({ reducedMotion: 'reduce', hasTouch: true, viewport: { width: 390, height: 844 } });
const study = '[Event "Phone coaching"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40"]\n[Result "*"]\n\n40. h4 Rxd4 41. Kg2 Rd2 *';
test('audit 16: New analysis explains itself and offers a separate route to another import', async ({ page }) => {
  await page.goto('/'); await importText(page, study);
  await page.getByRole('button', { name: 'More actions', exact: true }).click(); await page.getByRole('menuitem', { name: 'New analysis' }).click();
  const confirm = page.getByRole('dialog', { name: 'Start a new analysis?' });
  await expect(confirm.getByRole('button')).toHaveText(['', 'Keep current analysis', 'Import another game', 'Create new analysis']);
  await confirm.getByRole('button', { name: 'Import another game', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Bring your games.' })).toBeVisible();
  // Closing the import keeps the current game.
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(square(page, 'd4')).toHaveAttribute('aria-label', /White knight/);
});
