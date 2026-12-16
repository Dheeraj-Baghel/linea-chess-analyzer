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

test('the coach speaks plainly: no engine vocabulary in any bubble of a short game', async ({ page }) => {
  await load(page, study('Plain words', 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', '3... Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#'));
  const text = card(page).locator('.gr-text'), heading = card(page).locator('h3');
  const moves = [/^Go to 3(\.\.\.|…) Nd4/, /^Go to 4\. Nxe5/, /^Go to 4(\.\.\.|…) Qg5/, /^Go to 5\. Nxf7/, /^Go to 5(\.\.\.|…) Qxg2/, /^Go to 6\. Rf1/, /^Go to 6(\.\.\.|…) Qxe4\+/, /^Go to 7\. Be2/, /^Go to 7(\.\.\.|…) Nf3#/];
  for (const name of moves) {
    await page.getByRole('button', { name }).click();
    await expect(heading).toHaveText(/ is (a|an|the|brilliant)/);
    await expect(text).not.toHaveText(/engine|calculated|immediate recapture|legal repl/i);
    await expect(text).toHaveText(/[.!?]$/);
  }
  // Allowing mate in one, and the mate itself, in the coach's words.
  await page.getByRole('button', { name: /^Go to 7\. Be2/ }).click();
  await page.getByRole('button', { name: 'Show solution' }).click();
  await expect(text).toHaveText(/^This allows Nf3#, checkmate on the spot\. \S+ would have prevented it\.$/);
  await page.getByRole('button', { name: /^Go to 7(\.\.\.|…) Nf3#/ }).click();
  await expect(text).toHaveText(/^Nf3# is checkmate: .*king is in check and has no way out\.$/);
  // The teaching points under Explain are counted on the board, so they do not depend on the engine.
  const teach = page.locator('.coach-teach');
  await page.getByRole('button', { name: /^Go to 5\. Nxf7/ }).click();
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  await expect(teach).toHaveAttribute('data-move-type', 'capture');
  await expect(teach.locator('[data-point="threat"] dd')).toHaveText('Black was threatening Qxe5, taking the knight on e5 for free. Nxf7 deals with it.');
  await page.getByRole('button', { name: /^Go to 6\. Rf1/ }).click();
  // A new exercise always starts with the answer hidden.
  const explain = page.getByRole('button', { name: 'Explain', exact: true });
  if (await explain.isVisible()) await explain.click();
  await expect(teach).toHaveAttribute('data-move-type', 'defensive');
  await expect(teach.locator('[data-point="does"] dd')).toHaveText('A defensive move: it answers the threat of Qxh1+, taking the rook on h1 for free.');
  await page.getByRole('button', { name: /^Go to 7(\.\.\.|…) Nf3#/ }).click();
  await expect(page.locator('.coach-teach')).toHaveCount(0);
});

test('the coach level changes how much is said and is remembered', async ({ page }) => {
  const moves = '3... Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#';
  await load(page, study('Levels', 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3', moves));
  const text = card(page).locator('.gr-text'), teach = page.locator('.coach-teach');
  await page.getByRole('button', { name: /^Go to 6\. Rf1/ }).click();
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  const level = page.getByRole('combobox', { name: 'Coach level' });
  // No rating in this game: automatic means intermediate.
  await expect(level).toHaveValue('auto');
  await expect(level.locator('option').first()).toHaveText('Auto: Intermediate');
  await expect(text).toHaveAttribute('data-coach-level', 'intermediate');
  await expect(teach.locator('[data-point="does"]')).toHaveCount(1);
  await expect(card(page).locator('.gr-term')).toHaveCount(0);
  const intermediate = await text.innerText();

  await level.selectOption('beginner');
  await expect(text).toHaveAttribute('data-coach-level', 'beginner');
  await expect(card(page).locator('.gr-term')).toContainText(/^[A-Z]/);
  await expect(teach.locator('[data-point="does"]')).toHaveCount(1);

  await level.selectOption('advanced');
  await expect(text).toHaveAttribute('data-coach-level', 'advanced');
  await expect(text).toHaveText(intermediate);
  await expect(teach.locator('[data-point="does"]')).toHaveCount(0);
  await expect(teach.locator('[data-point="line"] dt')).toHaveText('After Rf1');
  await expect(card(page).locator('.gr-term')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('linea-coach-level'))).toBe('advanced');

  await level.selectOption('auto');
  await expect(text).toHaveAttribute('data-coach-level', 'intermediate');
  expect(await page.evaluate(() => localStorage.getItem('linea-coach-level'))).toBeNull();
});

test('the automatic level follows the rating of the coached player', async ({ page }) => {
  // The knight is attacked and the king has an escape square, so stepping away is simply sound.
  const pgn = '[Event "Rated"]\n[White "Me"]\n[Black "Them"]\n[WhiteElo "950"]\n[BlackElo "2100"]\n[SetUp "1"]\n[FEN "3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40"]\n[Result "*"]\n\n40. Nf3 Rd1+ 41. Kg2 Kf8 *';
  await load(page, pgn);
  await page.getByRole('button', { name: /^Go to 40\. Nf3/ }).click();
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  const level = page.getByRole('combobox', { name: 'Coach level' }), principle = page.locator('.coach-teach [data-point="principle"]');
  await expect(level.locator('option').first()).toHaveText('Auto: Beginner (rated 950)');
  await expect(card(page).locator('.gr-text')).toHaveAttribute('data-coach-level', 'beginner');
  await expect(card(page).locator('h3')).toHaveText(/Nf3 is (the best|an excellent|a good) move/);
  // A beginner is reminded of the principle after a good move too; an intermediate player is not.
  await expect(principle.locator('dd')).toHaveText('Start every move by asking what the opponent’s last move threatens.');
  await level.selectOption('intermediate');
  await expect(principle).toHaveCount(0);
});
