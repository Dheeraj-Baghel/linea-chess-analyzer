import { test, expect } from './fixtures.js';

// Stage 4 with the shipped engine: confidence and continuity in the guided review,
// and the short account of the game in the coach dialog.
const study = (event, fen, moves) => `[Event "${event}"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "${fen}"]\n[Result "*"]\n\n${moves} *`;
const card = page => page.locator('.guided-review .coach-stage .commentary-box');
async function reviewStatus(page) {
  return page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => { const request = indexedDB.open('linea-library'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    try { return await new Promise((resolve, reject) => { const request = db.transaction('reviews').objectStore('reviews').getAll(); request.onsuccess = () => resolve(request.result[0]?.snapshot?.generation.status || null); request.onerror = () => reject(request.error); }); }
    finally { db.close(); }
  });
}
async function load(page, text) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click();
  await dialog.locator('#import-text').fill(text);
  await dialog.getByRole('combobox', { name: 'PGN player to focus on' }).selectOption('w');
  await dialog.getByRole('button', { name: 'Load game', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect.poll(() => reviewStatus(page), { timeout: 45000 }).toBe('completed');
  const start = page.getByRole('button', { name: 'Start Game Review', exact: true });
  if (await start.isVisible()) await start.click();
}

test('a repeated verdict is shortened and reads the same in either direction', async ({ page }) => {
  await load(page, study('Drawn ending', '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', '1. Kd3 Kd5 2. e3 Ke5 3. Kd2 Ke4'));
  const text = card(page).locator('.gr-text');
  await page.getByRole('button', { name: /^Go to 1\. Kd3/ }).click();
  await expect(text).toHaveText('No move wins here: this ending is a draw against correct defence. After Kd3, Black holds with Kd5.');
  await page.getByRole('button', { name: /^Go to 2\. e3/ }).click();
  await expect(text).toHaveText('Still a draw with correct defence. After e3, Black holds with Ke5.');
  // Arriving from a later move gives the same sentence.
  await page.getByRole('button', { name: /^Go to 3\. Kd2/ }).click();
  await page.getByRole('button', { name: /^Go to 2\. e3/ }).click();
  await expect(text).toHaveText('Still a draw with correct defence. After e3, Black holds with Ke5.');
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  await expect(page.locator('.explanation-confidence')).toHaveText('How sure is this? Counted with legal moves');
});

test('the coach dialog tells the game in short and links to its turning points', async ({ page }) => {
  await load(page, study('Two loose pieces', '8/5pk1/6p1/8/3N4/1B4P1/5PK1/3r4 w - - 0 40', '40. Kf3 Rxd4 41. Bc4 Rxc4 42. Kg2 Rc2 43. Kf3 Rc3+ 44. Kg2 Rc2 45. Kf3 Kf6'));
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  const story = page.getByRole('dialog', { name: 'Analysis tools' }).getByRole('group', { name: 'The game in short' });
  await expect(story).toContainText('The turning point was 40. Kf3');
  await story.getByRole('button', { name: /40\. Kf3/ }).click();
  await expect(page.getByRole('dialog', { name: 'Analysis tools' })).toHaveCount(0);
  await expect(card(page).locator('h3')).toContainText('Kf3');
});
