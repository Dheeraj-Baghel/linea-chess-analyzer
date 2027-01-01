import { test, expect } from '../browser/fixtures.js';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { LESSONS } from '../../src/learn/gambits/index.js';
import { chapterMoves, learnerPlies, replay, withinVerdict } from '../../src/learn/lessonModel.js';

// Phase 2A: Learn > Gambits. Explorer, lesson player, both-side practice, quiz,
// local progress, keyboard use, phone and landscape layouts, and a live Stockfish
// re-check of stored assessments.
test.use({ reducedMotion: 'reduce' });
const square = (page, name) => page.locator(`.learn-board [data-square="${name}"]`);
const move = async (page, from, to) => { await square(page, from).click(); await square(page, to).click(); };
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const turn = page => page.locator('.practice-turn');
const READY = Object.keys(LESSONS).length;

test('the explorer lists 200 gambits and searches by name, code, opening and moves', async ({ page }) => {
  await page.goto('/learn');
  await expect(page).toHaveURL(/\/gambits$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Gambits');
  await expect(page.locator('.gb-row a')).toHaveCount(9);
  await expect(page.locator('.gb .chessboard')).toHaveCount(1);
  // Every catalogue entry has a lesson, so nothing is shown as planned and the ready-only filter is gone.
  expect(READY).toBe(200);
  await expect(page.locator('.gb-count')).toContainText('200 gambits');
  await expect(page.locator('.gambit-card.planned')).toHaveCount(0);
  await expect(page.locator('.gambit-status', { hasText: 'Planned' })).toHaveCount(0);
  await expect(page.getByLabel('Ready lessons only')).toHaveCount(0);
  const search = page.getByRole('searchbox');
  await search.fill('evans');
  await expect(page.locator('.gb-row button span').first()).toHaveText('Evans GambitC51 · White');
  await expect(page.locator('.gb-count')).toContainText(/^\d+ of 200 gambits$/);
  await search.fill('C21');
  await expect(page.locator('.gb-row button span', { hasText: /^Danish Gambit/ })).toBeVisible();
  await search.fill('e4 e5 f4');
  await expect(page.locator('.gb-row button span', { hasText: /^King's Gambit/ })).toBeVisible();
  await search.fill('zzzz');
  await expect(page.locator('.gb-list p')).toBeVisible();
  await search.fill('');
  await page.getByRole('button', { name: 'Black', exact: true }).click();
  await expect(page.locator('.gb-row small', { hasText: /· White/ })).toHaveCount(0);
  await expect(page.locator('.gb-row button span', { hasText: /^Budapest Gambit/ })).toBeVisible();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.locator('.gb-row')).toHaveCount(20);
  for (let count = 20; count < READY; count += 20) {
    await page.getByRole('button', { name: 'Show more gambits' }).click();
  }
  await expect(page.locator('.gb-row')).toHaveCount(READY);
  await page.getByRole('link', { name: "Study Queen's Gambit", exact: true }).click();
  await expect(page).toHaveURL(/\/gambits\/queens-gambit$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("Queen's Gambit");
  await page.goBack();
  await expect(page.locator('.gb-list')).toBeVisible();
});

test('Learn is loaded on demand and does not start the engine', async ({ page }) => {
  const requests = []; page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Gambits', exact: true })).toHaveAttribute('href', '/gambits');
  await expect(page.getByRole('link', { name: 'Openings' })).toBeVisible();
  await page.waitForLoadState('load');
  expect(requests.filter(path => /learn/i.test(path))).toEqual([]);
  requests.length = 0;
  await page.getByRole('link', { name: 'Gambits', exact: true }).click();
  await expect(page.locator('.gb-row a')).toHaveCount(9);
  expect(requests.some(path => /learn/i.test(path))).toBe(true);
  expect(requests.filter(path => /stockfish|\/engine\//.test(path))).toEqual([]);
  // The explorer lists every lesson but downloads none of them.
  const lessonFiles = () => requests.filter(path => /-gambit[.-][^/]*$/.test(path) && !/catalogue/.test(path));
  expect(lessonFiles()).toEqual([]);
  await page.getByRole('link', { name: /King's Gambit/ }).first().click();
  await expect(page.locator('.learn-board .chessboard')).toBeVisible();
  // Opening one lesson downloads that lesson and its engine results, and no other.
  expect(lessonFiles().length).toBeGreaterThanOrEqual(2);
  expect(lessonFiles().filter(path => !/kings-gambit/.test(path))).toEqual([]);
  await page.goBack();
  await page.getByRole('link', { name: /Budapest Gambit/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Budapest Gambit');
  expect(lessonFiles().filter(path => !/kings-gambit|budapest-gambit/.test(path))).toEqual([]);
  await page.goto('/gambits/');
  await expect(page).toHaveURL(/\/gambits$/);
  await page.goto('/gambits/jerome-gambit');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jerome Gambit');
  const catalogue = JSON.parse(readFileSync('src/learn/gambits/catalogue.json', 'utf8'));
  expect(catalogue.entries.filter(entry => !entry.lesson)).toEqual([]);
  await page.goto('/gambits/not-a-gambit');
  await expect(page.getByRole('alert')).toContainText('no gambit at this address');
});

for (const [width, height] of [[320, 568], [390, 844]]) test(`Learn can be reached from the home screen on a ${width}px phone`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true }), page = await context.newPage();
  await page.goto('/');
  const link = page.getByRole('link', { name: 'Gambits', exact: true });
  await expect(link).toBeVisible();
  const box = await link.boundingBox();
  expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width);
  // Above the fold, and not covering the two main actions.
  expect(box.y + box.height).toBeLessThanOrEqual(height);
  const actions = await page.locator('.hero-actions').boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(actions.y);
  expect(await overflow(page)).toBe(0);
  await link.tap();
  await expect(page).toHaveURL(/\/gambits$/);
  await expect(page.locator('.gb .chessboard')).toHaveCount(1);
  await page.getByRole('button',{name:'Browse'}).tap();
  await page.locator('.gb-row a').first().tap();
  await expect(page.locator('.learn-board .chessboard')).toBeVisible();
  await page.getByRole('link', { name: 'Linea home' }).tap();
  await expect(page.getByRole('link', { name: 'Gambits', exact: true })).toBeVisible();
  await context.close();
});

for (const lesson of Object.values(LESSONS)) test(`${lesson.name}: overview, every line steps to its verdict, both exercises can be solved`, async ({ page }) => {
  await page.goto(`/gambits/${lesson.id}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.name);
  await expect(page.getByRole('heading', { name: 'What you get' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What can go wrong' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sources' })).toBeVisible();
  await expect(page.locator('.lesson-eval')).toContainText('Stockfish');
  await page.getByRole('tab', { name: 'Lines' }).click();
  for (const [index, chapter] of lesson.chapters.entries()) {
    await page.locator('.lesson-chapters button').nth(index).click();
    await expect(page.locator('.lesson-line-title')).toHaveText(chapter.title);
    const sans = chapterMoves(chapter), final = replay(sans).at(-1);
    await expect(page.locator('.lesson-moves:visible button')).toHaveCount(sans.length);
    await page.getByRole('button', { name: 'Last position' }).click();
    await expect(page.locator('.lesson-verdict')).toContainText(chapter.verdict.text);
    await expect(page.locator('.lesson-verdict .lesson-eval')).toContainText('Stockfish');
    // The board shows the line's final position: the last move's squares are right.
    await expect(square(page, final.move.to)).toHaveAttribute('aria-label', new RegExp(`^${final.move.to}, ${final.move.color === 'w' ? 'White' : 'Black'} `));
    await expect(square(page, final.move.from)).toHaveAttribute('aria-label', new RegExp(`^${final.move.from}, empty`, 'i'));
  }
  await expect(page.locator('.lesson-chapters svg[aria-label="Studied"]')).toHaveCount(lesson.chapters.length);
  // Both exercises, played on the board exactly as written.
  await page.getByRole('tab', { name: 'Practice' }).click();
  for (const [index, practice] of lesson.practice.entries()) {
    await page.locator('.lesson-chapters button').nth(index).click();
    await expect(page.locator('.lesson-line-title')).toHaveText(practice.title);
    const positions = replay(practice.moves), plies = learnerPlies(practice);
    for (const [count, ply] of plies.entries()) {
      await expect(turn(page)).toHaveText(`Your move as ${practice.side === 'w' ? 'White' : 'Black'}. Move ${count + 1} of ${plies.length}.`);
      await move(page, positions[ply + 1].move.from, positions[ply + 1].move.to);
    }
    await expect(turn(page)).toHaveText('Exercise complete.');
    await expect(page.locator('.practice-feedback')).toContainText('Solved first time, without hints.');
  }
  await expect(page.locator('.lesson-chapters svg[aria-label="Solved"]')).toHaveCount(2);
  await page.getByRole('tab', { name: 'Quiz' }).click();
  await expect(page.locator('.lesson-quiz > li')).toHaveCount(lesson.quiz.length);
});

test('tabs and line stepping work from the keyboard', async ({ page }) => {
  await page.goto('/gambits/kings-gambit');
  const tab = name => page.getByRole('tab', { name });
  await tab('Overview').focus();
  await page.keyboard.press('ArrowRight');
  await expect(tab('Lines')).toBeFocused(); await expect(tab('Lines')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End'); await expect(tab('Quiz')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight'); await expect(tab('Overview')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'tab-lines');
  const counter = page.locator('.lesson-transport span');
  await expect(counter).toHaveText('3 / 14');
  await page.getByRole('button', { name: 'Next move' }).focus();
  await page.keyboard.press('ArrowRight'); await expect(counter).toHaveText('4 / 14');
  await expect(page.locator('.lesson-note')).toContainText('2... exf4');
  await expect(page.locator('.lesson-note')).toContainText('Black accepts');
  await page.keyboard.press('ArrowLeft'); await expect(counter).toHaveText('3 / 14');
  await page.keyboard.press('ArrowDown'); await expect(counter).toHaveText('14 / 14');
  await page.keyboard.press('ArrowUp'); await expect(counter).toHaveText('0 / 14');
  await page.keyboard.press('End'); await expect(counter).toHaveText('14 / 14');
  await expect(page.locator('.lesson-verdict')).toBeVisible();
  await page.keyboard.press('Home'); await expect(counter).toHaveText('0 / 14');
  await expect(page.getByRole('button', { name: 'Previous move' })).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByRole('button', { name: 'Next move' })).toBeFocused();
  await page.locator('.lesson-moves:visible button', { hasText: /^Nf3$/ }).press('Enter');
  await expect(counter).toHaveText('5 / 14');
  await expect(page.locator('.lesson-moves:visible button[aria-current="step"]')).toHaveText('Nf3');
});

test('practice as White: wrong move, playable alternative, hints, reveal and a clean rerun', async ({ page }) => {
  await page.goto('/gambits/kings-gambit');
  await page.getByRole('tab', { name: 'Practice' }).click();
  await expect(turn(page)).toHaveText('Your move as White. Move 1 of 5.');
  await move(page, 'a2', 'a3');
  await expect(page.locator('.practice-feedback')).toContainText('a3 is not the move here');
  await expect(square(page, 'a2')).toHaveAttribute('aria-label', /White pawn/);
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(page.locator('.practice-feedback')).toContainText('Attack the e5 pawn from the side.');
  await page.getByRole('button', { name: 'Another hint' }).click();
  await expect(page.locator('.practice-feedback')).toContainText('Move the pawn on f2.');
  await move(page, 'f2', 'f4');
  await expect(page.locator('.practice-feedback')).toContainText('f4 is right');
  await expect(turn(page)).toHaveText('Your move as White. Move 2 of 5.');
  await expect(square(page, 'f4')).toHaveAttribute('aria-label', /Black pawn/);
  await move(page, 'g1', 'f3'); await expect(turn(page)).toContainText('Move 3 of 5');
  await move(page, 'e4', 'd5'); await expect(turn(page)).toContainText('Move 4 of 5');
  await move(page, 'f1', 'b5');
  await expect(page.locator('.practice-feedback')).toContainText('Bb5+ is a good move too');
  await page.getByRole('button', { name: 'Show the move' }).click();
  await expect(page.locator('.practice-feedback')).toContainText('The move is Bc4.');
  await expect(turn(page)).toContainText('Move 5 of 5');
  await move(page, 'e1', 'g1');
  await expect(turn(page)).toHaveText('Exercise complete.');
  await expect(page.locator('.practice-feedback')).toContainText('Solved with help');
  await expect(page.locator('.lesson-chapters svg[aria-label="Solved"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Run it again' }).click();
  for (const [from, to] of [['f2', 'f4'], ['g1', 'f3'], ['e4', 'd5'], ['f1', 'c4'], ['e1', 'g1']]) await move(page, from, to);
  await expect(page.locator('.practice-feedback')).toContainText('Solved first time, without hints.');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('linea-learn-v1')));
  expect(saved.lessons['kings-gambit'].practice['kg-practice-white']).toEqual({ solved: true, clean: true });
});

test('practice as Black on a flipped board ends in the Kieninger mate', async ({ page }) => {
  await page.goto('/gambits/budapest-gambit');
  await page.getByRole('tab', { name: 'Practice' }).click();
  await expect(turn(page)).toHaveText('Your move as Black. Move 1 of 7.');
  // Black plays from the bottom: h8 is left of a8 and below a1.
  const a1 = await square(page, 'a1').boundingBox(), h8 = await square(page, 'h8').boundingBox();
  expect(h8.x).toBeLessThan(a1.x); expect(h8.y).toBeGreaterThan(a1.y);
  for (const [from, to] of [['e7', 'e5'], ['f6', 'g4'], ['b8', 'c6'], ['f8', 'b4'], ['d8', 'e7'], ['g4', 'e5'], ['e5', 'd3']]) await move(page, from, to);
  await expect(turn(page)).toHaveText('Exercise complete.');
  await expect(page.locator('.practice-feedback')).toContainText('Nd3# — that completes the exercise.');
  await expect(page.locator('.practice-feedback')).toContainText('Solved first time');
  await page.getByRole('button', { name: 'Next exercise' }).click();
  await expect(turn(page)).toHaveText('Your move as White. Move 1 of 7.');
});

test('practice can be played with the keyboard alone', async ({ page }) => {
  await page.goto('/gambits/queens-gambit');
  await page.getByRole('tab', { name: 'Practice' }).click();
  await expect(turn(page)).toHaveText('Your move as White. Move 1 of 3.');
  await square(page, 'a2').focus(); await page.keyboard.press('Enter');
  await page.keyboard.press('Alt+ArrowUp'); await page.keyboard.press('Alt+ArrowUp');
  await expect(square(page, 'a4')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.practice-feedback')).toContainText('a4 is right');
  await expect(turn(page)).toContainText('Move 2 of 3');
});

test('the quiz explains answers and progress survives a reload', async ({ page }) => {
  await page.goto('/gambits/danish-gambit');
  await expect(page.locator('.lesson-progress')).toContainText('0% complete');
  await page.getByRole('tab', { name: 'Quiz' }).click();
  const lesson = LESSONS['danish-gambit'], questions = page.locator('.lesson-quiz > li');
  await questions.nth(0).getByRole('button', { name: lesson.quiz[0].options[0], exact: true }).click();
  await expect(questions.nth(0).locator('.quiz-why')).toContainText('Not quite. The answer is “Two”.');
  for (const option of await questions.nth(0).getByRole('button').all()) await expect(option).toBeDisabled();
  for (const index of [1, 2, 3]) { await questions.nth(index).getByRole('button', { name: lesson.quiz[index].options[lesson.quiz[index].answer], exact: true }).click(); await expect(questions.nth(index).locator('.quiz-why')).toContainText('Correct.'); }
  await expect(page.locator('.quiz-score')).toHaveText('You scored 3 of 4.');
  await expect(page.locator('.lesson-progress')).toContainText('27% complete');
  await page.reload();
  await expect(page.locator('.lesson-progress')).toContainText('27% complete');
  await page.getByRole('tab', { name: 'Quiz' }).click();
  await expect(page.locator('.lesson-summary')).toContainText('Best score so far: 3 of 4.');
  await page.goto('/gambits');
  await expect(page.locator('.gb-row button').filter({hasText:'Danish Gambit'}).first()).toContainText('27% done');
  // Damaged storage is treated as no progress, not an error.
  await page.evaluate(() => localStorage.setItem('linea-learn-v1', '{oops'));
  await page.reload();
  await page.getByRole('searchbox').fill('Danish');
  await expect(page.locator('.gb-row button').filter({hasText:'Danish Gambit'}).first()).not.toContainText('% done');
});

for (const [label, viewport] of [['phone 390x844', { width: 390, height: 844 }], ['small phone 320x568', { width: 320, height: 568 }], ['landscape 844x390', { width: 844, height: 390 }], ['tablet 820x1180', { width: 820, height: 1180 }]]) {
  test(`${label}: no sideways scroll, board fits and stays in view while practising`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, hasTouch: true }), page = await context.newPage();
    await page.goto('/gambits');
    await expect(page.locator('.gb-row a')).toHaveCount(9);
    expect(await overflow(page)).toBe(0);
    for (const id of ['evans-gambit', 'budapest-gambit']) {
      await page.goto(`/gambits/${id}`);
      for (const name of ['Overview', 'Lines', 'Practice', 'Quiz']) {
        await page.getByRole('tab', { name }).click();
        expect(await overflow(page), `${id} ${name}`).toBe(0);
        const board = await page.locator('.learn-board .chessboard').boundingBox();
        expect(Math.abs(board.width - board.height)).toBeLessThan(1.5);
        expect(board.x).toBeGreaterThanOrEqual(0); expect(board.x + board.width).toBeLessThanOrEqual(viewport.width + 0.5);
        expect(board.height).toBeLessThanOrEqual(viewport.height);
      }
    }
    await page.getByRole('tab', { name: 'Practice' }).click();
    await page.locator('.lesson-actions').scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Hint', exact: true }).tap();
    const board = await page.locator('.learn-board .chessboard').boundingBox();
    expect(board.y).toBeGreaterThanOrEqual(-0.5); expect(board.y + board.height).toBeLessThanOrEqual(viewport.height + 0.5);
    for (const control of await page.locator('.lesson-actions button, .lesson-tabs button').all()) { const box = await control.boundingBox(); expect(Math.round(box.height)).toBeGreaterThanOrEqual(44); }
    await square(page, 'e7').tap(); await square(page, 'e5').tap();
    await expect(page.locator('.practice-feedback')).toContainText('e5 is right');
    await context.close();
  });
}

for (const theme of ['light', 'dark']) test(`no accessibility violations in ${theme} mode`, async ({ page }) => {
  await page.addInitScript(value => { try { localStorage.setItem('linea.appearance', value); } catch { /* Not needed. */ } }, theme);
  const check = async label => {
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(result.violations.map(item => `${label}: ${item.id} (${item.nodes.length}) ${item.nodes[0].target}`)).toEqual([]);
  };
  await page.goto('/gambits');
  expect(await page.evaluate(() => document.documentElement.dataset.theme === 'dark')).toBe(theme === 'dark');
  await expect(page.locator('.gb-row a')).toHaveCount(9);
  await check('explorer');
  await page.goto('/gambits/kings-gambit'); await check('overview');
  await page.getByRole('tab', { name: 'Lines' }).click(); await page.getByRole('button', { name: 'Last position' }).click(); await check('lines');
  await page.getByRole('tab', { name: 'Practice' }).click(); await move(page, 'a2', 'a3'); await page.getByRole('button', { name: 'Hint', exact: true }).click(); await check('practice wrong');
  await move(page, 'f2', 'f4'); await check('practice right');
  await page.getByRole('tab', { name: 'Quiz' }).click();
  await page.locator('.lesson-quiz > li').nth(0).getByRole('button').first().click(); await page.locator('.lesson-quiz > li').nth(1).getByRole('button').nth(1).click(); await check('quiz');
});

test('the theme button switches appearance and keeps it', async ({ page }) => {
  await page.goto('/gambits');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toBeVisible();
});

// One decisive line from every lesson (its first trap that is not a mate, else its main
// line), re-searched live. Lessons are split into groups so that no test's time limit
// depends on how many lessons exist: every lesson is still covered, and each group's
// limit is its worst case (engine start plus three seconds a position) with headroom.
const LIVE_GROUP = 10, LIVE_MS = 3000;
const livePicks = Object.values(LESSONS).map(lesson => [lesson.id, (lesson.chapters.find(item => item.kind === 'trap' && !item.verdict.mate) || lesson.chapters.find(item => item.kind === 'main')).id]);
for (let start = 0; start < livePicks.length; start += LIVE_GROUP) {
  const group = livePicks.slice(start, start + LIVE_GROUP);
  test(`live Stockfish agrees with the stored assessments, lessons ${start + 1}–${start + group.length} of ${livePicks.length}`, async ({ page }) => {
    test.setTimeout(30000 + group.length * LIVE_MS * 3);
    await page.goto('/sample');
    for (const [lessonId, chapterId] of group) {
      const chapter = LESSONS[lessonId].chapters.find(item => item.id === chapterId), fen = replay(chapterMoves(chapter)).at(-1).fen;
      const result = await page.evaluate(async ({ position, ms }) => {
        const { LocalEngine } = await import('/src/engine.js');
        window.__learnEngine ||= new LocalEngine(); await window.__learnEngine.ready;
        const data = await window.__learnEngine.analyze({ fen: position, depth: 18, ms, multiPv: 1, fresh: true });
        const line = (data.completeLines.length ? data.completeLines : data.lines)[0];
        return { cp: line.cp, mate: line.mate, depth: line.depth };
      }, { position: fen, ms: LIVE_MS });
      expect(withinVerdict(chapter.verdict, result), `${lessonId}/${chapterId}: ${JSON.stringify(result)}`).toBe(true);
    }
  });
}
test('the live engine groups cover every lesson exactly once', () => {
  expect(livePicks.map(([id]) => id).sort()).toEqual(Object.keys(LESSONS).sort());
});
