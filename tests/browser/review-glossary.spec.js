import { test,expect } from './fixtures.js';
import { importText, matePgn, openMoves, reviewed, showReview, counter } from './helpers.js';

const byButton=(page,name)=>page.getByRole('button',{name,exact:true});
const dialog=(page,name)=>page.getByRole('dialog',{name,exact:true});
const show=(page,i)=>page.evaluate(async index=>{
  const {present}=await import('/tests/fixtures/coach-board.jsx');present(index,{animation:false});
},i);
const boardState=page=>page.locator('#diagram-test .chessboard').evaluate(el=>({
  pieces:[...el.querySelectorAll('[data-square] img')].map(n=>[n.closest('[data-square]').dataset.square,n.src]),
  last:[...el.querySelectorAll('.last-move')].map(n=>n.dataset.square),history:history.length,url:location.href,
}));

test('board fixture: a mouse click opens the word, Enter still highlights, and closing returns to the same card',async ({page})=>{
  await page.goto('/sample');await show(page,1);
  const host=page.locator('#diagram-test'),pins=byButton(host,'pins'),question=byButton(host,'What is a pin?');
  await expect(question).toBeVisible();const before=await boardState(page);
  await pins.focus();await page.keyboard.press('Enter');await expect(dialog(page,'Pin')).toHaveCount(0);
  await pins.click();const pin=dialog(page,'Pin');await expect(pin).toBeVisible();
  await expect(pin.locator('.word-game p')).toHaveText("Black brings the bishop out and pins your knight.");
  await expect(pin.getByRole('img')).toBeVisible();await expect(pin.getByRole('heading',{name:'Why it matters'})).toBeVisible();
  await expect(pin.getByRole('link',{name:'Back to glossary'})).toHaveAttribute('href','/glossary');
  await page.keyboard.press('Escape');await expect(pin).toHaveCount(0);await expect(pins).toBeFocused();
  await question.click();await byButton(pin,'Close chess word').click();await expect(question).toBeFocused();
  await question.click();await expect(pin).toBeVisible();await page.mouse.click(3,3);await expect(pin).toHaveCount(0);
  await question.click();await byButton(pin,'Show it on the board').click();await expect(pin).toHaveCount(0);
  await expect(host.locator('[data-coach-focus="idea"][data-arrow-from="g4"][data-arrow-to="d1"]')).toHaveCount(1);
  expect(await boardState(page)).toEqual(before);
  await show(page,0);await expect(host.locator('.word-questions')).toHaveCount(0);
});

for(const width of [390,320])test.describe(`at ${width}px`,()=>{
  test.use({hasTouch:true,reducedMotion:'reduce'});
  test('board fixture: a finger highlights first, the question opens a bottom sheet',async ({page})=>{
    await page.setViewportSize({width,height:844});await page.goto('/sample');await show(page,8);
    const host=page.locator('#diagram-test'),verb=byButton(host,'forks'),question=byButton(host,'What is a fork?');
    await expect(question).toBeVisible();const before=await boardState(page);
    const lines=await question.evaluate(e=>{const range=document.createRange();range.selectNodeContents(e);return range.getClientRects().length;});
    expect(lines).toBe(1);await verb.tap();await expect(verb).toHaveAttribute('aria-pressed','true');
    await expect(dialog(page,'Fork')).toHaveCount(0);await verb.tap();await expect(verb).toHaveAttribute('aria-pressed','false');
    await question.tap();const panel=dialog(page,'Fork');await expect(panel).toBeVisible();
    const bounds=await panel.boundingBox();expect(bounds.y+bounds.height).toBeCloseTo(844,0);expect(bounds.width).toBeLessThanOrEqual(width);
    await expect(panel.getByRole('heading',{name:'In this game'})).toHaveCount(1);
    expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await byButton(panel,'Show it on the board').tap();await expect(panel).toHaveCount(0);
    await expect(host.locator('[data-coach-arrow="line"][data-coach-focus="idea"]')).toHaveCount(2);
    expect(await boardState(page)).toEqual(before);
  });
});

test('a real reviewed mate opens the right entry without changing the game, label or address',async ({page})=>{
  await page.goto('/sample');await importText(page,matePgn);await showReview(page);await reviewed(page);await openMoves(page);
  await byButton(page,'Go to 2. g4, Blunder').click();await expect(byButton(page,'Show solution')).toBeVisible();
  await expect(page.locator('.word-questions, .word-sheet')).toHaveCount(0);
  await byButton(page,'Try this position again').click();await expect(page.locator('.drill-panel')).toBeVisible();
  await expect(page.locator('.word-questions, .word-sheet')).toHaveCount(0);await page.keyboard.press('Escape');
  await byButton(page,'Go to 2… Qh4#, Best').click();const ask=byButton(page,'What is Fool’s mate?');await expect(ask).toBeVisible();
  const url=page.url(),label=await page.locator('.gr-move.current').getAttribute('aria-label');
  await ask.click();const panel=dialog(page,'Fool’s mate');await expect(panel).toBeVisible();
  await page.keyboard.press('ArrowLeft');await byButton(panel,'Show it on the board').click();
  await expect(page.locator('[data-arrow-from="h4"][data-arrow-to="e1"][data-coach-focus="idea"]')).toHaveCount(1);
  expect(page.url()).toBe(url);await expect(counter(page)).toHaveText('4');await expect(page.locator('.gr-move.current')).toHaveAttribute('aria-label',label);
});

test('Learn has five word groups, alternative spellings, direct links, keyboard navigation and Back',async ({page})=>{
  await page.setViewportSize({width:320,height:740});await page.goto('/learn/gambits');
  await page.getByRole('link',{name:'Glossary'}).click();await expect(page).toHaveURL(/\/glossary$/);
  for(const group of ['Tactics','Checkmates','Position','Endgames','Basics'])await expect(page.getByRole('heading',{name:group,exact:true})).toBeVisible();
  const search=page.getByRole('searchbox');await search.fill('pinned');const pin=page.getByRole('link',{name:'Pin',exact:true});
  await pin.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(/\/glossary\/pin$/);
  await expect(page.getByRole('heading',{name:'Pin',exact:true})).toBeFocused();
  await page.getByRole('link',{name:'Relative pin',exact:true}).click();await expect(page).toHaveURL(/\/glossary\/relative-pin$/);
  await page.goBack();await expect(page.getByRole('heading',{name:'Pin',exact:true})).toBeVisible();
  await page.goBack();await expect(search).toHaveValue('pinned');await page.goto('/learn/words/pin');await expect(page).toHaveURL(/\/glossary\/pin$/);
  await expect(page.getByRole('heading',{name:'Pin',exact:true})).toBeVisible();await expect(page.locator('.word-board svg image')).toHaveCount(4);
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});
