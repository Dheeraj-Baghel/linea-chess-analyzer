import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { clickMove, counter, importText, matePgn, openMoves, overviewReview, reviewed, scanned, shortDeepCheck, showReview } from './helpers.js';

// The review on small screens: what stays with the board, the way between the two tabs, the line player,
// and the next key moment. The real engine is used.
test.beforeEach(({ page }) => shortDeepCheck(page));
const real = JSON.parse(readFileSync('tests/fixtures/review-comparison/validation-set.json', 'utf8')).games.find(game => game.id === '182588901895').pgn;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => page.getByRole('navigation', { name: 'Analysis workspace views' }).getByRole('button', { name, exact: true });
const card = page => page.getByRole('region', { name: 'Current move coaching' }), tried = page => page.getByRole('region', { name: 'Variation move feedback' }), line = page => page.getByRole('region', { name: 'Engine line' }), key = page => button(page, 'Next key moment (K)');
async function guided(page, width, height, pgn = matePgn) { await page.setViewportSize({ width, height }); await page.goto('/sample'); await importText(page, pgn); await showReview(page); await scanned(page); await reviewed(page); await openMoves(page); }
const blunder = async page => {
  await button(page, 'Go to 2. g4, Blunder').click();
  await expect(button(page, 'Try this position again')).toBeVisible();
  await button(page, 'Show solution').click();
};
// Everything of the review that can be pressed is inside the screen, is large enough, and nothing lies over it.
async function reachable(page, scope) {
  for (const item of await page.locator(scope).locator('button:visible:not(:disabled)').all()) {
    await item.scrollIntoViewIfNeeded(); const box = await item.boundingBox(), name = await item.evaluate(node => node.getAttribute('aria-label') || node.textContent), { width, height } = page.viewportSize();
    expect(box.x, name).toBeGreaterThanOrEqual(0); expect(box.x + box.width, name).toBeLessThanOrEqual(width); expect(box.y + box.height, name).toBeLessThanOrEqual(height + 1); expect(box.height, name).toBeGreaterThanOrEqual(36);
    await item.click({ trial: true });
  }
}
// The better move of a comment is Best, or Book when it leads to a known position. Book is told after the deeper check.
const BETTER = /^\S+ is (the best|a book) move$/;
const sideways = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('on a phone the label and the comment stay with the board, and Full explanation opens them in the review', async ({ page }) => {
  await guided(page, 390, 844); await blunder(page); await expect(card(page)).toBeHidden(); await tab(page, 'Board').click();
  await expect(card(page).locator('h3')).toHaveText('g4 is a blunder'); await expect(card(page).locator('.gr-text')).toContainText('Qh4#', { timeout: 20000 }); const words = await card(page).locator('.gr-text').innerText(); await expect(card(page).locator('.gr-eval-box')).toHaveText('−M1');
  await button(page, 'Next move (Right arrow)').click(); await expect(card(page).locator('h3')).toHaveText('Qh4# is the best move'); await button(page, 'Previous move (Left arrow)').click();
  await button(page, 'Full explanation').click(); await expect(tab(page, 'Review')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('.gr-card .gr-text')).toHaveText(words); await expect(page.locator('.gr-explain')).toContainText('What can follow: 2… Qh4#');
  await overviewReview(page); await tab(page, 'Board').click(); await expect(card(page)).toHaveCount(0); // The overview has no current move to speak of.
});

test('a line is played on the board of a phone and leads back to the tab it was opened from', async ({ page }) => {
  await guided(page, 390, 844); await blunder(page); await button(page, 'Explain').click(); await button(page, 'Play reviewed line').click();
  await expect(page.locator('.chessboard')).toBeInViewport({ ratio: 1 }); await expect(line(page)).toHaveCount(1); await expect(line(page)).toBeFocused(); await expect(button(page, 'Line: next move')).toBeInViewport({ ratio: 1 }); await expect(page.locator('.navigation-bar')).toHaveCount(0);
  await button(page, 'Line: next move').click(); await expect(page.locator('[data-square="h4"]')).toHaveAttribute('aria-label', /Black queen/); await button(page, 'Preferred alternative').click(); await expect(line(page)).toHaveAttribute('data-line-step', '0');
  await button(page, 'Back to review').click(); await expect(tab(page, 'Review')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('.gr-card h3')).toHaveText('g4 is a blunder'); await expect(button(page, 'Explain')).toBeFocused();
  await tab(page, 'Board').click(); await button(page, 'Play the line').click(); await expect(line(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(tab(page, 'Board')).toHaveAttribute('aria-pressed', 'true'); await expect(card(page)).toBeVisible();
  // The other tab closes the line: it never plays on unseen.
  await button(page, 'Play the line').click(); await button(page, 'Play the line').click(); await expect(button(page, 'Pause the line')).toBeVisible(); await tab(page, 'Review').click(); await expect(line(page)).toHaveCount(0); await expect(page.locator('.gr-card h3')).toHaveText('g4 is a blunder'); await tab(page, 'Board').click(); await expect(counter(page)).toHaveText('3'); await page.waitForTimeout(1800); await expect(counter(page)).toHaveText('3');
});

test('a tried move is judged beside the board of a phone, and the game is one tap away', async ({ page }) => {
  await guided(page, 390, 844); await blunder(page); await tab(page, 'Board').click(); const better = page.locator('.board-coach .coach-alternative'), san = (await better.innerText()).match(/Try (\S+) instead/)[1]; await better.click();
  await expect(tried(page).locator('h3')).toHaveText(BETTER, { timeout: 30000 }); await expect(tried(page).locator('h3')).toContainText(san); await expect(tried(page).locator('.gr-text')).toHaveText(/\S/, { timeout: 20000 }); await expect(card(page)).toHaveCount(0); await button(page, 'Return to game').click(); await expect(counter(page)).toHaveText('2'); await expect(tried(page)).toHaveCount(0);
  await clickMove(page, 'h2', 'h3'); await expect(tried(page).locator('h3')).toHaveText(/^h3 is /, { timeout: 30000 }); await button(page, 'Details').click(); await expect(page.getByRole('heading', { name: 'Game Review', exact: true })).toBeVisible(); await expect(page.locator('.gr-card h3')).toHaveText(/^h3 is /);
});

test('the move list shows the current move when its tab is opened, also after moves were made on the board tab', async ({ page }) => {
  await guided(page, 390, 844, real); await tab(page, 'Board').click(); await page.keyboard.press('End'); await expect(counter(page)).toHaveText('54'); await tab(page, 'Review').click();
  const outside = () => page.evaluate(() => { const list = document.querySelector('.gr-moves').getBoundingClientRect(), move = document.querySelector('.gr-move.current').getBoundingClientRect(); return Math.round(Math.max(0, list.top - move.top, move.bottom - list.bottom)); });
  await expect.poll(outside).toBe(0); await tab(page, 'Board').click(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); await tab(page, 'Review').click(); await expect.poll(outside).toBe(0);
});

test('turning the phone keeps the move, the tried line and the line that is played', async ({ page }) => {
  await guided(page, 390, 844); await blunder(page); await button(page, 'Explain').click(); await button(page, 'Play reviewed line').click(); await button(page, 'Line: next move').click();
  await page.setViewportSize({ width: 844, height: 390 }); await expect(line(page)).toHaveCount(1); await expect(line(page)).toBeVisible(); await expect(line(page)).toHaveAttribute('data-line-step', '2'); await expect(page.locator('.navigation-bar, .gr-stepper, .gr-transport')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 }); await expect(line(page)).toHaveCount(1); await expect(line(page)).toHaveAttribute('data-line-step', '2'); await button(page, 'Back to review').click(); await expect(page.locator('.gr-card h3')).toHaveText('g4 is a blunder');
});

for (const [width, height] of [[1280, 720], [390, 844], [844, 390]]) test(`the next key moment goes from one important move to the next at ${width}x${height}`, async ({ page }) => {
  await guided(page, width, height, real); await page.keyboard.press('Home'); const names = await page.locator('.gr-move.move-entry').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')));
  const wanted = names.flatMap((name, index) => /, (Brilliant|Great|Mistake|Miss|Blunder)$/.test(name) ? [index + 1] : []); expect(wanted.length).toBeGreaterThan(2); const seen = [];
  for (let i = 0; i < wanted.length; i++) { await (i % 2 ? page.keyboard.press('k') : key(page).click()); await expect(page.locator('.gr-move.move-entry.current')).toHaveAttribute('aria-label', names[wanted[i] - 1]); seen.push(Number(await counter(page).textContent())); }
  expect(seen).toEqual(wanted); await expect(key(page)).toBeDisabled(); await page.keyboard.press('k'); await expect(counter(page)).toHaveText(String(wanted.at(-1)));
  await page.keyboard.press('Home'); await overviewReview(page); await page.keyboard.press('k'); await expect(counter(page)).toHaveText(String(wanted[0])); await expect(page.locator('.gr-card h3')).toBeVisible(); // Also from the overview.
});

test.describe('with a finger', () => { test.use({ hasTouch: true });
const SMALL = [[390, 844], [320, 568], [844, 390], [667, 375], [768, 1024], [1024, 768]];
// No sideways scrolling, every button of the scope can be pressed, and no accessibility fault in either theme.
async function check(page, name, scope) {
  expect(await sideways(page), name).toBeLessThanOrEqual(0); await reachable(page, scope);
  for (const theme of ['light', 'dark']) { await page.evaluate(mode => { document.documentElement.dataset.theme = mode; }, theme); const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(scan.violations.map(item => `${name} ${theme}: ${item.id} ${item.nodes[0].target}`)).toEqual([]); }
}
for (const [width, height] of SMALL) test(`the review, its explanation and the overview fit and can be reached at ${width}x${height}, in both themes`, async ({ page }) => {
  test.setTimeout(150000); await guided(page, width, height); await blunder(page); await expect(page.locator('.gr-card .gr-text')).toHaveText(/\S/, { timeout: 20000 });
  await check(page, 'review', '.review-column .gr-actions, .review-column .gr-card, .review-back-bar'); await button(page, 'Explain').click(); await check(page, 'explanation', '.review-column .gr-card');
  await overviewReview(page); await check(page, 'overview', '.review-panel-heading, .gr-footer');
});
for (const [width, height] of SMALL) test(`the board, a line and a tried move fit and can be reached at ${width}x${height}, in both themes`, async ({ page }) => {
  test.setTimeout(150000); await guided(page, width, height); await blunder(page); const phone = await tab(page, 'Board').isVisible();
  if (phone) { await tab(page, 'Board').click(); await expect(page.locator('.board-coach .gr-text')).toHaveText(/\S/, { timeout: 20000 }); await check(page, 'board', '.board-column .review-back-bar, .board-coach'); } else { await expect(page.locator('.board-coach')).toHaveCount(0); await button(page, 'Explain').click(); }
  await button(page, phone ? 'Play the line' : 'Play reviewed line').click(); await expect(line(page)).toHaveCount(1); await check(page, 'line', '.explanation-playback'); await page.keyboard.press('Escape');
  await page.locator('.coach-alternative:visible').click(); await expect(page.locator('h3[data-label]:visible').first()).toHaveText(BETTER, { timeout: 30000 }); await check(page, 'tried move', phone ? '.board-coach' : '.review-column .gr-card, .review-column .gr-actions');
});
});

test('closing a line beside the board gives the keyboard back to Explain, not to the way out', async ({ page }) => {
  await guided(page, 1280, 720); await blunder(page);
  for (const leave of [() => page.keyboard.press('Escape'), () => button(page, 'Back to review').press('Enter')]) { await button(page, 'Explain').click(); await button(page, 'Play reviewed line').click(); await expect(line(page)).toBeFocused(); await leave(); await expect(button(page, 'Explain')).toBeFocused(); }
});

test('a phone held sideways shows the comment of a move that is chosen in the list, and one transport for a line', async ({ page }) => {
  await guided(page, 844, 390, real); const move = page.locator('.gr-move.move-entry').nth(20); await move.scrollIntoViewIfNeeded(); await move.click(); await expect(page.locator('.gr-card h3')).toBeInViewport({ ratio: 1 }); await expect(page.locator('.gr-move.move-entry.current')).toHaveCount(1);
  await button(page, 'Explain').click(); await button(page, 'Play reviewed line').click(); await expect(page.locator('.illustration-controls')).toBeVisible(); await button(page, 'Line: next move').click(); await expect(line(page)).toHaveAttribute('data-line-step', '2');
});

test('a long player name does not reach into the board on a small phone', async ({ page }) => {
  await guided(page, 320, 568, matePgn.replace(/\[White "[^"]*"\]/, '[White "averyveryverylongplayername"]\n[WhiteElo "2305"]')); await tab(page, 'Board').click(); await page.keyboard.press('End');
  expect(await page.evaluate(() => { const board = document.querySelector('.chessboard').getBoundingClientRect(); return [...document.querySelectorAll('.player-name > *, .captured-pieces > *')].map(node => node.getBoundingClientRect()).filter(box => box.width && box.bottom > board.top + 1 && box.top < board.bottom - 1).length; })).toBe(0);
});

test('the focus view keeps the comment with the board', async ({ page }) => {
  await guided(page, 1280, 720); await blunder(page); await expect(card(page)).toHaveCount(0); await button(page, 'Analysis tools').click(); await page.getByRole('dialog').getByRole('button', { name: 'Expand board into focus view', exact: true }).click();
  await expect(card(page).locator('h3')).toHaveText('g4 is a blunder'); await button(page, 'Full explanation').click(); await expect(page.locator('.review-panel')).toBeVisible(); await expect(page.locator('.gr-explain')).toBeVisible(); await expect(card(page)).toHaveCount(0);
});
