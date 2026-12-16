import { test, expect } from './fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { clickMove, square } from './helpers.js';

// Stage 7 with the shipped engine: a reviewed mistake is tried again on the
// board, attempts are judged from live move reviews, and exercises are saved.
const study = (event, fen, moves) => `[Event "${event}"]\n[White "Me"]\n[Black "Them"]\n[SetUp "1"]\n[FEN "${fen}"]\n[Result "*"]\n\n${moves} *`;
const card = page => page.locator('.guided-review .coach-stage .commentary-box');
const retryCard = page => page.getByRole('region', { name: 'Try this position again' });
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('linea-practice-v1') || 'null'));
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
// The knight on d4 is attacked and the king has an escape square: 40. h4 simply loses the knight.
const LOOSE = '3r2k1/5ppp/8/8/3N4/6P1/5P1P/6K1 w - - 0 40', GAME = '40. h4 Rxd4 41. Kg2 Rd2';

test('a reviewed mistake is tried again on the board and the review stays as it was', async ({ page }) => {
  await load(page, study('Retry', LOOSE, GAME));
  await page.getByRole('button', { name: /^Go to 40\. h4/ }).click();
  const heading = await card(page).locator('h3').innerText();
  expect(heading).toMatch(/^h4 is a (mistake|blunder)$/);
  await expect(card(page)).not.toContainText(/N[a-h][1-8]|knight goes to/);
  await expect(card(page).locator('.coach-alternative')).toHaveCount(0);
  await expect(page.locator('[data-explanation-square], .illustration-arrow')).toHaveCount(0);
  await page.getByRole('button', { name: 'Try this position again' }).click();
  const retry = retryCard(page);
  await expect(retry.locator('h3')).toHaveText('Your move');
  await expect(retry.locator('.retry-text')).toHaveText('White to move. Find a better move than h4.');
  // The exact position before the mistake.
  await expect(square(page, 'd4')).toHaveAttribute('aria-label', /White knight/);
  await expect(square(page, 'h2')).toHaveAttribute('aria-label', /White pawn/);
  await expect(page.locator('[data-explanation-square]')).toHaveCount(0);
  await retry.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(retry.getByRole('list', { name: 'Hints' }).locator('li')).toHaveCount(1);

  // 1. The move from the game.
  await clickMove(page, 'h2', 'h4');
  await expect(retry.locator('h3')).toHaveText('That is the move from the game');
  await expect(square(page, 'h2')).toHaveAttribute('aria-label', /White pawn/);
  await retry.getByRole('button', { name: 'Try again', exact: true }).click();
  // 2. Another move that leaves the knight where it is.
  await clickMove(page, 'g1', 'g2');
  await expect(retry.locator('h3')).toHaveText(/Not better than the game move|Better, but there is more/, { timeout: 30000 });
  // The live review of the attempt says what went wrong without naming the better move or drawing it.
  const attempt = page.getByRole('region', { name: 'Live variation move review' });
  await expect(attempt).toBeVisible();
  await expect(attempt.locator('.gr-text')).not.toHaveText(/would have|[Bb]etter was|engine prefers/);
  await expect(attempt.getByRole('button', { name: 'Explain this move' })).toHaveCount(0);
  await expect(page.locator('[data-explanation-square]')).toHaveCount(0);
  await retry.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(retry.locator('h3')).toHaveText('Your move');
  await expect(square(page, 'g1')).toHaveAttribute('aria-label', /White king/);
  // 3. The knight steps away: accepted, whether or not it is the engine's first choice.
  await clickMove(page, 'd4', 'f3');
  await expect(retry).toHaveAttribute('data-retry-status', /^(solved|sound)$/, { timeout: 30000 });
  const store = await saved(page), items = Object.values(store.items);
  expect(items.some(item => item.exercise.moveLabel === '40. h4' && item.attempts.length === 1 && item.attempts[0].solved && item.attempts[0].tries === 3 && item.attempts[0].hints === 1)).toBe(true);

  await retry.getByRole('button', { name: 'Back to the review', exact: true }).click();
  await expect(retryCard(page)).toHaveCount(0);
  await expect(card(page).locator('h3')).toHaveText(heading);
  await expect(square(page, 'h4')).toHaveAttribute('aria-label', /White pawn/);
});

test('the answer can be shown, and the exercise comes back from the practice list', async ({ page }) => {
  await load(page, study('Answer', LOOSE, GAME));
  await page.getByRole('button', { name: /^Go to 40\. h4/ }).click();
  await page.getByRole('button', { name: 'Try this position again' }).click();
  const retry = retryCard(page);
  await retry.getByRole('button', { name: 'Show the answer', exact: true }).click();
  await expect(retry.locator('h3')).toHaveText('The answer');
  await expect(retry.locator('.retry-text')).toContainText('The engine’s move was N');
  // The knight has left d4 on the board: the engine line is being shown.
  await expect(square(page, 'd4')).not.toHaveAttribute('aria-label', /White knight/);
  const store = await saved(page), item = Object.values(store.items).find(entry => entry.exercise.moveLabel === '40. h4');
  expect(item.attempts.at(-1)).toMatchObject({ solved: false, revealed: true });
  expect(item.box).toBe(0);
  await retry.getByRole('button', { name: 'Back to the review', exact: true }).click();

  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  const practice = page.getByRole('dialog', { name: 'Analysis tools' }).getByRole('group', { name: 'Practice' });
  await expect(practice).toContainText('SAVED');
  await practice.getByRole('button', { name: /^Practise the position before 40\. h4/ }).click();
  await expect(page.getByRole('dialog', { name: 'Analysis tools' })).toHaveCount(0);
  await expect(retryCard(page).locator('h3')).toHaveText('Your move');
  await expect(square(page, 'd4')).toHaveAttribute('aria-label', /White knight/);
});

test('a saved exercise from another game opens as a position and accepts its stored solution', async ({ page }) => {
  // An exercise saved earlier from a game that is not loaded now.
  const exercise = { id: 'other-game:7', gameId: 'gone', signature: 'other-game', ply: 7, fen: '6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1', color: 'w', kind: 'endgame',
    played: { uci: 'b2b7', san: 'Qb7' }, best: { uci: 'b2b8', san: 'Qb8#', piece: 'q', to: 'b8' }, line: ['b2b8'], loss: 0, label: 'miss', moveLabel: '4. Qb7', bestType: 'mate', players: { white: 'Ann', black: 'Ben' } };
  await page.addInitScript(item => {
    if (!localStorage.getItem('linea-practice-v1')) localStorage.setItem('linea-practice-v1', JSON.stringify({ version: 1, items: { [item.id]: { exercise: item, box: 0, due: '2026-01-01T00:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z', attempts: [] } } }));
  }, exercise);
  await load(page, study('Other', LOOSE, GAME));
  const before = page.url();
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  const practice = page.getByRole('dialog', { name: 'Analysis tools' }).getByRole('group', { name: 'Practice' });
  await practice.getByRole('button', { name: /^Practise the position before 4\. Qb7, Ann against Ben/ }).click();
  const retry = retryCard(page);
  await expect(retry.locator('.retry-text')).toHaveText('White to move. Find a better move than Qb7.');
  await expect(square(page, 'b2')).toHaveAttribute('aria-label', /White queen/);
  await retry.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(retry.getByRole('list', { name: 'Hints' })).toHaveText('There is a checkmate.');
  await clickMove(page, 'b2', 'b8');
  await expect(retry).toHaveAttribute('data-retry-status', 'solved');
  await expect(retry.locator('.retry-text')).toHaveText('Qb8# is the engine’s first choice here.');
  const store = await saved(page);
  expect(store.items['other-game:7'].attempts).toHaveLength(1);
  expect(store.items['other-game:7'].attempts[0]).toMatchObject({ solved: true, tries: 1, hints: 1 });
  // Solved with a hint: it stays in its box and comes back tomorrow.
  expect(store.items['other-game:7'].box).toBe(0);
  await retry.getByRole('button', { name: 'Close the exercise' }).click();
  await expect(page.getByRole('heading', { name: /^Other/ })).toBeVisible();
  await expect(page).toHaveURL(before);
  await expect(retry).toHaveCount(0);
});

test('a practice session runs the due exercises one after another', async ({ page }) => {
  const make = (id, fen, played, best, label) => ({ id, gameId: 'gone', signature: id.split(':')[0], ply: 3, fen, color: 'w', kind: 'endgame', played, best, line: [best.uci], loss: 0, label: 'miss', moveLabel: label, bestType: 'mate', players: { white: 'Ann', black: 'Ben' } });
  const items = [
    make('first:3', '6k1/5ppp/8/8/8/8/1Q3PPP/6K1 w - - 0 1', { uci: 'b2b7', san: 'Qb7' }, { uci: 'b2b8', san: 'Qb8#', piece: 'q', to: 'b8' }, '2. Qb7'),
    make('second:3', '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', { uci: 'a1a7', san: 'Ra7' }, { uci: 'a1a8', san: 'Ra8#', piece: 'r', to: 'a8' }, '2. Ra7'),
  ];
  await page.addInitScript(list => {
    if (!localStorage.getItem('linea-practice-v1')) localStorage.setItem('linea-practice-v1', JSON.stringify({ version: 1, items: Object.fromEntries(list.map((exercise, index) => [exercise.id, { exercise, box: 0, due: `2026-01-0${index + 1}T00:00:00.000Z`, createdAt: '2026-01-01T00:00:00.000Z', attempts: [] }])) }));
  }, items);
  // A game without errors for White, so the session holds exactly the two saved positions.
  await load(page, study('Clean', '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', '1. Ra8#'));
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  const practice = page.getByRole('dialog', { name: 'Analysis tools' }).getByRole('group', { name: 'Practice' });
  await practice.getByRole('button', { name: 'Practise 2 due positions' }).click();
  const retry = retryCard(page);
  await expect(retry.locator('.retry-text')).toHaveText('White to move. Find a better move than Qb7.');
  await clickMove(page, 'b2', 'b8');
  await expect(retry).toHaveAttribute('data-retry-status', 'solved');
  await retry.getByRole('button', { name: 'Next exercise', exact: true }).click();
  await expect(retry.locator('.retry-text')).toHaveText('White to move. Find a better move than Ra7.');
  await expect(square(page, 'a1')).toHaveAttribute('aria-label', /White rook/);
  await clickMove(page, 'a1', 'a8');
  await expect(retry).toHaveAttribute('data-retry-status', 'solved');
  await expect(retry.getByRole('button', { name: 'Next exercise', exact: true })).toHaveCount(0);
  const store = await saved(page);
  // Both solved cleanly: each moves up a box and comes back in three days.
  expect(store.items['first:3']).toMatchObject({ box: 1 });
  expect(store.items['second:3']).toMatchObject({ box: 1 });
  await retry.getByRole('button', { name: 'Close the exercise', exact: true }).click();
  await expect(retryCard(page)).toHaveCount(0);
});

// Automated WCAG A/AA checks of the panels added for coaching, in both themes, and keyboard use of the exercise.
const violations = async (page, selector) => {
  await page.waitForTimeout(250);
  const results = await new AxeBuilder({ page }).include(selector).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  return results.violations.map(item => ({ id: item.id, impact: item.impact, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }));
};
for (const theme of ['light', 'dark']) test(`teaching points, coach level, exercise and practice list are accessible in the ${theme} theme`, async ({ page, browserName }) => {
  // Safari moves to buttons with Option+Tab unless the user has turned on full keyboard access.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.addInitScript(value => { localStorage.setItem('linea.appearance', value); }, theme);
  await load(page, study('Accessible', LOOSE, GAME));
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await page.getByRole('button', { name: /^Go to 40\. h4/ }).click();
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  await expect(page.locator('.coach-teach')).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Coach level' })).toBeVisible();
  expect(await violations(page, '.guided-review .coach-stage .commentary-box')).toEqual([]);
  // The move list: a figurine move ("Rxd4") must keep its text in the spoken name of its button.
  expect(await violations(page, '.gr-moves')).toEqual([]);
  await page.getByRole('button', { name: 'Hide', exact: true }).click();

  // The exercise from the keyboard: start it, ask for a hint, move on with Tab.
  const again = page.getByRole('button', { name: 'Try this position again' });
  await again.focus(); await page.keyboard.press('Enter');
  const retry = retryCard(page);
  await expect(retry.locator('h3')).toHaveText('Your move');
  await retry.getByRole('button', { name: 'Hint', exact: true }).focus(); await page.keyboard.press('Enter');
  await expect(retry.getByRole('list', { name: 'Hints' }).locator('li')).toHaveCount(1);
  await page.keyboard.press(tab);
  await expect(retry.getByRole('button', { name: 'Show the answer', exact: true })).toBeFocused();
  expect(await violations(page, '.retry-card')).toEqual([]);
  await page.keyboard.press(tab);
  await expect(retry.getByRole('button', { name: 'Back to the review', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(retryCard(page)).toHaveCount(0);

  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  await expect(page.locator('.practice-panel')).toBeVisible();
  expect(await violations(page, '.practice-panel')).toEqual([]);
});

// A phone-sized screen: the coach card, the exercise and the practice list fit without sideways scrolling.
test('coaching, the exercise and the practice list fit a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, study('Phone', LOOSE, GAME));
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const inside = async locator => { const box = await locator.boundingBox(); expect(box.x).toBeGreaterThanOrEqual(-1); expect(box.x + box.width).toBeLessThanOrEqual(391); };
  // A phone shows the board and the review as two tabs. Guided review opens on the first move, 40. h4.
  await page.getByRole('navigation', { name: 'Analysis workspace views' }).getByRole('button', { name: 'Review', exact: true }).click();
  await page.getByRole('button', { name: 'Start Game Review', exact: true }).click();
  await expect(card(page)).toBeVisible();
  await page.getByRole('button', { name: 'Explain', exact: true }).click();
  await expect(page.locator('.coach-teach')).toBeVisible();
  await inside(card(page)); expect(await overflow()).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  // The exercise moves to the board tab and brings its question and hints with it.
  await page.getByRole('button', { name: 'Try this position again' }).click();
  const retry = retryCard(page);
  await expect(square(page, 'd4')).toBeVisible();
  await expect(retry.locator('h3')).toHaveText('Your move');
  await retry.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(retry.getByRole('list', { name: 'Hints' }).locator('li')).toHaveCount(1);
  await inside(retry); expect(await overflow()).toBeLessThanOrEqual(0);
  await retry.getByRole('button', { name: 'Back to the review', exact: true }).click();
  await expect(retryCard(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
  await expect(page.locator('.practice-panel')).toBeVisible();
  await inside(page.locator('.practice-panel')); expect(await overflow()).toBeLessThanOrEqual(0);
});

test('Practice stays reachable from home, including future exercises, and returns to the list', async ({ page }) => {
  await page.goto('/');
  const open = () => page.getByRole('button', { name: 'Practice', exact: true }).click();
  const list = page.getByRole('dialog', { name: 'Practice' });
  await open();
  await expect(list.getByRole('button', { name: 'Import a game' })).toBeVisible();
  await page.keyboard.press('Escape');
  await load(page, study('Practice from home', LOOSE, GAME));
  await open();
  await expect(list.getByRole('button', { name: /Practise the position before 40/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/');
  await page.setViewportSize({ width: 390, height: 844 });
  await open();
  await list.getByRole('button', { name: /Practise the position before 40/ }).click();
  const retry = retryCard(page);
  await expect(retry.locator('h3')).toHaveText('Your move');
  await retry.getByRole('button', { name: 'Show the answer' }).click();
  await retry.getByRole('button', { name: 'Close the exercise' }).click();
  await expect(list).toContainText('Nothing is due now.');
  await expect(list.getByRole('button', { name: /Practise the position before 40/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
