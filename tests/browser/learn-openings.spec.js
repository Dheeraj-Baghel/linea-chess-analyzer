import { test, expect } from '@playwright/test';

test('browse the book, replay a line and return to the filtered list', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/gambits');
  await page.getByRole('link', { name: 'Openings' }).click();
  await expect(page.locator('.gl-edition')).toContainText('3,865');
  const search = page.getByRole('searchbox');
  await search.fill('B90');
  await expect(page.locator('.gambit-card').first()).toContainText('Najdorf');
  await search.fill('1. e4 c5');
  await page.locator('.gambit-card').first().click();
  await expect(page.locator('h1')).toContainText('Sicilian Defense');
  await page.getByRole('button', { name: 'First position' }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.st-mobile-moves [aria-current="step"]')).toContainText('e4');
  await page.getByTitle('Flip board').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.goBack();
  await expect(search).toHaveValue('1. e4 c5');
  await search.fill('Ruy Lopez');
  await page.locator('.gambit-card').first().click();
  await page.reload();
  await expect(page.locator('h1')).toContainText('Ruy Lopez');
});

test('study, practice both colours, take the quiz and save progress', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/openings/B20-e4-c5');
  const button = name => page.getByRole('button', { name, exact: true });
  const tab = name => page.locator('.studio nav').getByText(name, { exact: true }).click();
  const move = async (from, to) => {
    for (const square of [from, to]) await page.locator('.learn-board [data-square="' + square + '"]').click();
  };
  await page.getByRole('button', {name:/^Study the line/}).click();
  await page.keyboard.press('End');
  await expect(page.locator('.it-copy')).toContainText('takes the pawn');
  await tab('Learn');
  await page.locator('.it-list').getByText('Compare plans').click();
  await expect(page.getByText('White’s plan')).toBeVisible();
  await page.keyboard.press('End');
  await tab('Learn');
  await page.locator('.it-list').getByText('Play the trap').click();
  await expect(page.locator('.it-kicker')).toHaveText('Siberian trap');
  await button('Next move').click();
  await expect(page.locator('.it-copy')).toContainText('h3');
  await page.keyboard.press('End');
  await tab('Learn');
  await page.locator('.it-list').getByText('Avoid the trap').click();
  await page.keyboard.press('End');
  await tab('Practice');
  await move('d2', 'd4');
  await expect(page.locator('.practice-feedback')).toContainText('is legal');
  await button('Hint').click();
  await expect(page.locator('.practice-feedback')).toContainText('cover d5');
  await button('Restart').click();
  await move('e2', 'e4');
  await move('g1', 'f3');
  await move('d2', 'd4');
  await expect(page.locator('.practice-turn')).toHaveText('Exercise complete.');
  await button('Next exercise').click();
  await move('c7', 'c5');
  await move('d7', 'd6');
  await move('c5', 'd4');
  await expect(page.locator('.practice-turn')).toHaveText('Exercise complete.');
  await button('Next exercise').click();
  await move('c6', 'd4');
  await expect(page.locator('.practice-turn')).toHaveText('Exercise complete.');
  await button('Next exercise').click();
  await button('Show the move').click();
  await expect(page.locator('.practice-turn')).toHaveText('Exercise complete.');
  await tab('Quiz');
  for (const answer of ['c7', 'd4', 'c5']) await button(answer).click();
  await expect(page.locator('.quiz-score')).toContainText('3 of 3');
  await page.reload();
  await expect(page.locator('.it-map .it-label').first()).toContainText('100%');
  await page.getByText('All openings').click();
  await page.getByRole('searchbox').fill('1. e4 c5');
  await expect(page.locator('.gambit-card').first()).toContainText('100% done');
});

test('board stays put across tabs and arrows paint over pieces', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  for (const id of ['C50-e4-e5-Nf3-Nc6-Bc4', 'A09-Nf3-d5-c4']) {
    await page.goto('/openings/'+id);
    const board = page.locator('.chessboard');
    await expect(board).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    expect(await board.evaluate(el=>['.coach-arrows','.annotation-layer'].every(selector=>
      Number(getComputedStyle(el.querySelector(selector)).zIndex)>Number(getComputedStyle(el.querySelector('.piece-wrap')).zIndex)))).toBe(true);
    for(const viewport of [{width:1366,height:768},{width:390,height:844}]) {
      await page.setViewportSize(viewport);
      const initial = await board.boundingBox();
      for(const button of await page.locator('.italian nav button').all()) {
        await button.click();
        expect(await board.boundingBox()).toEqual(initial);
      }
      await page.locator('.italian nav button').first().click();
    }
  }
});
