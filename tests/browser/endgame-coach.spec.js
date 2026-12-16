import { test, expect } from './fixtures.js';
import { square } from './helpers.js';

// Constructed endings reviewed by the shipped Stockfish build. The coach text
// comes from the rules and the solved pawn ending; the engine supplies the label.
const study = (event, fen, moves) => `[Event "${event}"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "${fen}"]\n[Result "*"]\n\n${moves} *`;
const card = page => page.locator('.guided-review .coach-stage .commentary-box');
const mark = (page, name) => page.locator(`[data-explanation-square="${name}"]`);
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

test('a stalemate that throws away a win names the mate that was available', async ({ page }) => {
  await load(page, study('Stalemate', 'k7/8/2K5/1Q6/8/8/8/8 w - - 0 1', '1. Qb6'));
  await page.getByRole('button', { name: /^Go to 1\. Qb6/ }).click();
  await expect(page.locator('[data-explanation-square], .illustration-arrow')).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Show solution' }).click();
  await expect(card(page).locator('.gr-text')).toHaveText("Qb6 throws away the win with stalemate! Black's king has nowhere to move and isn't in check. Qb7# delivers checkmate because your king on c6 protects the queen.");
  await expect(card(page).locator('.coach-opening')).toHaveText('Stalemate');
  await expect(mark(page, 'a8')).toHaveAttribute('data-tone', 'threat');
  await expect(mark(page, 'b7')).toHaveAttribute('data-tone', 'preferred');
  await card(page).getByRole('button', { name: /Try Qb7# instead/ }).click();
  await expect(square(page, 'b7')).toHaveAttribute('aria-label', /White queen/);
});

test('a king and pawn ending is explained from the solved table and its proven line is playable', async ({ page }) => {
  await load(page, study('King and pawn', '4k3/8/3K4/4P3/8/8/8/8 w - - 0 1', '1. e6 Kd8 2. e7+ Ke8 3. Ke6'));
  await page.getByRole('button', { name: /^Go to 1\. e6/ }).click();
  await expect(page.locator('[data-explanation-square], .illustration-arrow')).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Show solution' }).click();
  const text = card(page).locator('.gr-text');
  await expect(text).toHaveText("e6 throws away the win! Black holds the draw by taking the opposition with Kd8, forcing your king to give way instead of advancing in front of the pawn.");
  await expect(card(page).locator('.coach-opening')).toHaveText('Opposition');
  await expect(page.locator('.illustration-arrow')).toHaveCount(1);
  await page.getByRole('button', { name: /^Go to 1(\.\.\.|…) Kd8/ }).click();
  await expect(text).toHaveText("Kd8 is the only move that draws: it takes the opposition, so White's king cannot step forward.");
  await page.getByRole('button', { name: /^Go to 3\. Ke6/ }).click();
  await expect(text).toHaveText("Ke6 gives stalemate: Black's king has nowhere to move and isn't in check, so the game is drawn.");
  await page.getByRole('button', { name: /^Go to 1\. e6/ }).click();
  await expect(card(page).locator('.coach-opening')).toHaveText('Opposition');
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  // The bubble keeps two sentences; the rest of the explanation is shown here.
  await expect(page.locator('.gr-more')).toHaveText('Only Ke6 wins: the king stands in front of its pawn on the sixth rank, which wins whoever is to move.');
  const details = page.getByRole('region', { name: 'Endgame coaching' });
  await expect(page.locator('[data-fact-kind="win-to-draw"]')).toHaveAttribute('data-fact-source', 'endgame-proof');
  await details.getByRole('button', { name: /^Proven win\s*1\. Ke6/ }).click();
  await expect(page.getByRole('button', { name: /^Explore 1\. Ke6/ })).toBeVisible();
  await expect(square(page, 'e6')).toHaveAttribute('aria-label', /White king/);
});

test('a pawn race is counted with legal pushes', async ({ page }) => {
  await load(page, study('Race', '6k1/8/8/7p/P7/8/8/1K6 w - - 0 1', '1. Kc2 h4 2. a5 h3'));
  await page.getByRole('button', { name: /^Go to 1\. Kc2/ }).click();
  await expect(page.locator('[data-explanation-square], .illustration-arrow')).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Show solution' }).click();
  await expect(card(page).locator('.gr-text')).toHaveText("Kc2 loses a move in the pawn race. Counting pushes, Black's h-pawn now promotes first. After a5, your a-pawn would have promoted first.");
  await expect(card(page).locator('.coach-opening')).toHaveText('Pawn race');
  await expect(mark(page, 'h1')).toHaveAttribute('data-tone', 'plan');
});

test('the Lucena position and the bridge are named from tablebase-checked definitions', async ({ page }) => {
  await load(page, study('Lucena', '6K1/3k2P1/8/8/8/8/7r/R7 w - - 0 1', '1. Re1 Rh3 2. Re4 Rh1 3. Kf7 Rf1+'));
  await page.getByRole('button', { name: /^Go to 1\. Re1/ }).click();
  await expect(card(page).locator('.gr-text')).toHaveText("Re1 reaches the Lucena position: your pawn is one step from promotion with the king in front of it, and the rook on the e-file keeps Black's king away. This is a known win: the rook goes to e4 to shelter your king from checks.");
  await expect(card(page).locator('.coach-opening')).toHaveText('Lucena position');
  await page.getByRole('button', { name: /^Go to 2\. Re4/ }).click();
  await expect(card(page).locator('.gr-text')).toHaveText('Re4 starts building the bridge. From e4 the rook can block the checks once your king steps out from in front of the pawn, and this known winning method keeps the win.');
  await expect(mark(page, 'e4')).toHaveAttribute('data-tone', 'preferred');
});

test('a rook pawn with the wrong bishop is explained as a known draw', async ({ page }) => {
  await load(page, study('Wrong bishop', '5k2/8/8/7P/4K3/3B4/8/8 b - - 0 1', '1... Kg7 2. Kf5 Kh8'));
  await page.getByRole('button', { name: /^Go to 1(\.\.\.|…) Kg7/ }).click();
  await expect(card(page).locator('.gr-text')).toContainText('can never control h8');
  await expect(card(page).locator('.gr-text')).toContainText('a known draw');
  await expect(card(page).locator('.coach-opening')).toHaveText('Wrong-colored bishop');
  await expect(mark(page, 'h8')).toHaveAttribute('data-tone', 'plan');
});

test('an endgame error shows a comparison table, route arrows and the endgame review', async ({ page }) => {
  await load(page, study('Race review', '6k1/8/8/7p/P7/8/8/1K6 w - - 0 1', '1. Kc2 h4 2. a5 h3 3. a6 h2 4. a7 h1=Q 5. a8=Q+ Kg7'));
  await page.getByRole('button', { name: /^Go to 1\. Kc2/ }).click();
  await expect(page.locator('[data-explanation-square], .illustration-arrow')).toHaveCount(0);
  await card(page).getByRole('button', { name: 'Show solution' }).click();
  await expect(page.locator('.illustration-arrow[data-explanation-kind="route"]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  const table = page.getByRole('table', { name: "The played move compared with the engine's move" });
  await expect(table.getByRole('row', { name: /Promotes first/ })).toContainText("Black's pawn");
  await expect(table.getByRole('row', { name: /Promotes first/ })).toContainText('Your pawn');
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  const endgame = page.getByRole('dialog', { name: 'Analysis tools' }).getByRole('group', { name: 'Endgame review' });
  await expect(endgame).toContainText('you entered the endgame clearly ahead');
  await expect(endgame.getByRole('button', { name: /Pawn races and counting: 1 error/ })).toBeVisible();
  // Trying a position again opens the board before the mistake, without the answer.
  await endgame.getByRole('button', { name: /Before 1\. Kc2/ }).click();
  await expect(page.getByRole('dialog', { name: 'Analysis tools' })).toHaveCount(0);
  await expect(square(page, 'b1')).toHaveAttribute('aria-label', /White king/);
});
