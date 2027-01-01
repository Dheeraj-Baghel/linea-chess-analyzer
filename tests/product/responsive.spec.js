import { test, expect } from '../browser/fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { counter, openMoves, square } from '../browser/helpers.js';

// Phase 1B: responsive layouts. Geometry is measured in the real browser; nothing
// here mocks layout. Each check names the audit finding it protects.
test.use({ reducedMotion: 'reduce' });

const PORTRAIT = [[320, 568], [360, 740], [375, 667], [390, 844], [412, 915], [768, 1024]];
const LANDSCAPE = [[667, 375], [844, 390], [915, 412]];
const DESKTOP = [[1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]];
// The audited board sides before Phase 1B. A layout change must never shrink them.
const AUDITED = { '320x568': 244, '360x740': 284, '375x667': 299, '390x844': 314, '412x915': 336, '667x375': 125, '768x1024': 640, '844x390': 140, '915x412': 162, '1024x768': 548, '1280x720': 500, '1366x768': 548, '1440x900': 680, '1920x1080': 760 };

async function sample(page) { await page.goto('/sample'); await expect(page.getByRole('gridcell')).toHaveCount(64); }
const frame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
function geometry(page) {
  return page.evaluate(() => {
    const rect = selector => { const node = [...document.querySelectorAll(selector)].find(item => item.getClientRects().length); return node ? node.getBoundingClientRect().toJSON() : null; };
    const controls = [...document.querySelectorAll('.workspace-tools, .review-back-bar button')].filter(node => node.getClientRects().length).map(node => node.getBoundingClientRect().toJSON());
    return { width: innerWidth, height: innerHeight, pageWidth: document.documentElement.scrollWidth, pageHeight: document.documentElement.scrollHeight, board: rect('.chessboard'), boardColumn: rect('.board-column'), transport: rect('.navigation-bar'), header: rect('.workspace-topbar'), panel: rect('.review-panel'), controls };
  });
}
async function importPosition(page, fen) {
  await page.goto('/'); await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'PGN game', exact: true }).first().click();
  await dialog.getByRole('button', { name: 'FEN position', exact: true }).click();
  await dialog.locator('#import-text').fill(fen); await dialog.getByRole('button', { name: 'Load position', exact: true }).click();
  await expect(dialog).toHaveCount(0); await expect(page.getByRole('gridcell')).toHaveCount(64);
}

test('audit 07: the board, one-row header and player rows fit the first screen at every audited size', async ({ page }) => {
  test.setTimeout(120000);
  await sample(page);
  for (const [width, height] of [...PORTRAIT, ...LANDSCAPE, ...DESKTOP]) {
    await page.setViewportSize({ width, height }); await frame(page);
    const size = `${width}x${height}`, measured = await geometry(page);
    expect(measured.pageWidth, `${size} has no sideways page scroll`).toBeLessThanOrEqual(width);
    expect(Math.abs(measured.board.width - measured.board.height), `${size} board is square`).toBeLessThanOrEqual(1);
    expect(measured.board.width, `${size} board is never smaller than before`).toBeGreaterThanOrEqual(AUDITED[size]);
    expect(measured.board.right, `${size} board is inside the viewport`).toBeLessThanOrEqual(width);
    expect(measured.header.height, `${size} header is one row`).toBeLessThanOrEqual(60);
    expect(measured.boardColumn.bottom, `${size} board column is visible without scrolling`).toBeLessThanOrEqual(height);
    expect(measured.boardColumn.right, `${size} board column is inside the viewport`).toBeLessThanOrEqual(width);
    for (const control of measured.controls) expect(Math.min(control.width, control.height), `${size} tools and back targets`).toBeGreaterThanOrEqual(36);
  }
});

for (const [width, height] of LANDSCAPE) {
  test(`audit 07: ${width}×${height} landscape gives chess the height and puts the moves beside it`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await sample(page); await openMoves(page); await frame(page); // The move list is in the guided review.
    const measured = await geometry(page);
    expect(measured.board.width).toBeGreaterThanOrEqual(Math.floor(height * .8));
    expect(measured.pageHeight, 'no vertical page scroll').toBeLessThanOrEqual(height);
    expect(measured.panel.left, 'the move list is beside the board').toBeGreaterThanOrEqual(measured.board.right);
    expect(measured.panel.right).toBeLessThanOrEqual(width);
    expect(measured.panel.width).toBeGreaterThanOrEqual(280);
    expect(measured.transport).toBeNull();
    await expect(page.locator('.review-back-bar h2')).toHaveText('Linea Review');
    // Both surfaces are visible, so the phone Board/Moves tabs are not shown.
    await expect(page.getByRole('navigation', { name: 'Analysis workspace views' })).toBeHidden();
    await expect(page.locator('.move-entry.current')).toBeVisible();
    await page.getByRole('button', { name: 'Analysis tools', exact: true }).click();
    for (const name of ['Go to move', 'Playback speed']) await expect(page.getByRole('combobox', { name, exact: true })).toBeVisible();
    for (const name of ['Flip board (F)', 'Play moves']) {
      const control = page.getByRole('button', { name, exact: true });
      await expect(control).toBeVisible();
      expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
  });
}

test('audit 07: the move list scrolls inside itself on a short screen and the page has no playback bar', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 }); await sample(page); await openMoves(page);
  await expect(page.locator('.navigation-bar, .gr-transport, .gr-stepper')).toHaveCount(0);
  expect(await page.locator('.gr-moves').evaluate(list => list.scrollHeight > list.clientHeight)).toBe(true);
  const before = await counter(page).textContent();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(counter(page)).toHaveText(String(Number(before) + 1));
  const measured = await geometry(page);
  expect(measured.pageHeight).toBeLessThanOrEqual(390); expect(measured.pageWidth).toBeLessThanOrEqual(844);
  expect(measured.panel.bottom).toBeLessThanOrEqual(390);
  // The current move stays inside the visible part of the list.
  expect(await page.evaluate(() => { const list = document.querySelector('.gr-moves').getBoundingClientRect(), move = document.querySelector('.move-entry.current').getBoundingClientRect(); return move.top >= list.top && move.bottom <= list.bottom; })).toBe(true);
});

test.describe('rotation', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('audit 07: rotating mid-game keeps the game, move, branch, marks, flip and engine workers', async ({ page }) => {
    await page.addInitScript(() => {
      const Native = window.Worker; window.__workers = 0;
      window.Worker = class extends Native { constructor(...args) { super(...args); window.__workers += 1; } };
    });
    await sample(page);
    for (let index = 0; index <= 4; index++) {
      await page.getByRole('button', { name: 'Analysis tools', exact: true }).tap();
      await page.getByRole('combobox', { name: 'Go to move', exact: true }).selectOption(String(index));
      await expect(counter(page)).toHaveText(String(index));
    }
    await expect(counter(page)).toHaveText('4');
    // A manual mark on the main line, then a branch from the same position.
    await page.getByRole('button', { name: 'Analysis tools', exact: true }).tap();
    await page.getByRole('dialog').getByRole('button', { name: /^Annotate/ }).tap();
    await square(page, 'h4').tap(); await expect(square(page, 'h4').locator('.square-mark')).toHaveCount(1);
    await page.getByRole('button', { name: 'Exit annotation mode', exact: true }).tap();
    await page.getByRole('button', { name: 'Analysis tools', exact: true }).tap();
    await page.getByRole('button', { name: 'Flip board (F)', exact: true }).tap();
    await expect(page.locator('.square').first()).toHaveAttribute('data-square', 'h1');
    await page.evaluate(() => { window.__board = document.querySelector('.chessboard'); });
    const state = async () => ({
      counter: await counter(page).textContent(), mark: await square(page, 'h4').locator('.square-mark').count(),
      flipped: await page.locator('.square').first().getAttribute('data-square'),
      sameBoard: await page.evaluate(() => window.__board === document.querySelector('.chessboard')),
      position: await page.evaluate(() => [...document.querySelectorAll('[data-square]')].map(node => node.getAttribute('aria-label')).join('|')),
      workers: await page.evaluate(() => window.__workers), url: page.url(),
    });
    const portrait = await state();
    expect(portrait).toMatchObject({ counter: '4', mark: 1, flipped: 'h1', sameBoard: true });

    await page.setViewportSize({ width: 844, height: 390 }); await frame(page);
    expect(await state()).toEqual(portrait);
    const landscape = await geometry(page);
    expect(landscape.board.width).toBeGreaterThanOrEqual(312); expect(landscape.panel.left).toBeGreaterThanOrEqual(landscape.board.right);

    // Explore a branch in landscape, then rotate back: the branch and its ply survive.
    await expect(square(page, 'a2')).toHaveAttribute('aria-label', /White pawn/);
    await square(page, 'a2').tap(); await square(page, 'a3').tap();
    await expect(square(page, 'a3')).toHaveAttribute('aria-label', /White pawn/);
    await expect(page.getByRole('button', { name: 'Return to game', exact: true })).toBeVisible();
    const branch = await state();
    await page.setViewportSize({ width: 390, height: 844 }); await frame(page);
    expect(await state()).toEqual(branch);
    await expect(square(page, 'a3')).toHaveAttribute('aria-label', /White pawn/);
    await expect(page.getByRole('navigation', { name: 'Analysis workspace views' })).toBeHidden();
    await expect(page.locator('.review-panel')).toBeVisible();
    expect((await geometry(page)).board.width).toBe(314);
  });

  test('audit 07: touch promotion and a FEN import work in landscape', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await importPosition(page, '7k/P7/8/8/8/8/8/6K1 w - - 0 1');
    await square(page, 'a7').tap(); await square(page, 'a8').tap();
    const picker = page.getByRole('dialog', { name: 'Choose your promotion.' });
    await expect(picker).toBeVisible();
    const box = await picker.boundingBox(); expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(390);
    await page.getByRole('button', { name: 'Promote to knight', exact: true }).tap();
    await expect(square(page, 'a8')).toHaveAttribute('aria-label', /White knight/);
    expect((await geometry(page)).board.width).toBeGreaterThanOrEqual(312);
  });
});

test('audit 07: 1024 × 768 keeps the header on one row and the board on the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 }); await sample(page); await frame(page);
  const measured = await geometry(page);
  expect(measured.header.height).toBeLessThanOrEqual(56);
  expect(measured.board.width).toBe(548);
  expect(measured.boardColumn.bottom).toBeLessThanOrEqual(768);
  expect(measured.pageHeight).toBeLessThanOrEqual(768);
  for (const name of ['Analysis tools', 'Export', 'More actions']) await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  // The large desktop layout is unchanged.
  await page.setViewportSize({ width: 1440, height: 900 }); await frame(page);
  expect((await geometry(page)).board.width).toBe(680);
});

test('the condensed header keeps Analysis tools and moves secondary actions into one menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await sample(page);
  expect((await geometry(page)).header.height).toBeLessThanOrEqual(60);
  for (const name of ['Analysis tools', 'More actions', 'Switch to dark mode']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(Math.min(box.width, box.height), `${name} touch target`).toBeGreaterThanOrEqual(44);
  }
  const more = page.getByRole('button', { name: 'More actions', exact: true });
  await more.click(); await expect(more).toHaveAttribute('aria-expanded', 'true');
  const menu = page.getByRole('menu', { name: 'More actions' });
  await expect(menu.getByRole('menuitem')).toHaveText(['Export', 'New analysis', 'Practice']);
  const box = await menu.boundingBox(); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390);
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown'); await expect(menu.getByRole('menuitem', { name: 'New analysis' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(menu).toHaveCount(0); await expect(more).toBeFocused();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await more.click(); await page.getByRole('menuitem', { name: 'Export' }).click();
  await expect(page.getByRole('dialog', { name: 'Take your analysis with you.' })).toBeVisible();
  await page.keyboard.press('Escape');
  // A tap outside closes the menu without acting.
  await more.click(); await expect(menu).toBeVisible(); await square(page, 'e4').click({ force: true }); await expect(menu).toHaveCount(0);
});

for (const width of [320, 344, 360, 375]) {
  test(`audit 08: the import dialog has no clipped source or sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 }); await page.goto('/');
    await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Bring your games.' });
    await expect(dialog).toBeVisible();
    const contained = async label => {
      const result = await dialog.evaluate(node => {
        const bounds = node.getBoundingClientRect();
        const outside = [...node.querySelectorAll('button, input, select, textarea, p, li, label, h2')].filter(item => { const rect = item.getBoundingClientRect(); return rect.width && !item.closest('.sr-only') && (rect.right > bounds.right + .5 || rect.left < bounds.left - .5); }).map(item => item.textContent.trim().slice(0, 30) || item.getAttribute('aria-label'));
        return { scroll: node.scrollWidth - node.clientWidth, outside };
      });
      expect(result, label).toEqual({ scroll: 0, outside: [] });
    };
    const sources = dialog.getByRole('group', { name: 'Import source' }).getByRole('button');
    await expect(sources).toHaveCount(4);
    for (const source of await sources.all()) { const box = await source.boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.x + box.width).toBeLessThanOrEqual(width); }
    // Chess.com: a long username and a validation message stay inside the dialog.
    await dialog.getByLabel('Chess.com username').fill('a_remarkably_long_username_that_keeps_going_1234567890'); await contained('long username');
    await dialog.getByLabel('Chess.com username').fill('bad name!'); await dialog.getByRole('button', { name: 'Find recent games', exact: true }).click();
    await expect(dialog.getByRole('alert')).toBeVisible(); await contained('Chess.com validation');
    await expect(dialog.getByLabel('Chess.com username')).toHaveValue('bad name!');
    await sources.nth(1).click(); await expect(dialog.getByLabel('Lichess username')).toBeVisible(); await contained('Lichess');
    await sources.nth(2).click(); await dialog.locator('#import-text').fill('not a game'); await dialog.getByRole('button', { name: 'Load game', exact: true }).click();
    await expect(dialog.getByRole('alert')).toBeVisible(); await contained('PGN validation');
    await sources.nth(3).click(); await contained('game link');
    await sources.nth(2).click(); // FEN is an option inside PGN game.
    await dialog.getByRole('button', { name: 'FEN position', exact: true }).click(); await dialog.locator('#import-text').fill('8/8/8 w - -');
    await dialog.getByRole('button', { name: 'Load position', exact: true }).click(); await expect(dialog.getByRole('alert')).toBeVisible(); await contained('FEN validation');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('audit 08: a shrunken visual viewport (on-screen keyboard) keeps the focused field and submit reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/');
  await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Bring your games.' }), field = dialog.getByLabel('Chess.com username');
  await field.focus();
  // Browsers do not expose a real keyboard to automation: report the same
  // visual viewport a 336px keyboard produces and send its resize event.
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => 508 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect.poll(async () => (await dialog.boundingBox()).height).toBeLessThanOrEqual(508 - 24);
  await expect.poll(async () => { const box = await field.boundingBox(); return box.y >= 0 && box.y + box.height <= 508; }).toBe(true);
  const submit = dialog.getByRole('button', { name: 'Find recent games', exact: true });
  await submit.scrollIntoViewIfNeeded();
  const box = await submit.boundingBox(); expect(box.y + box.height).toBeLessThanOrEqual(508);
  // Closing the keyboard restores the full dialog.
  await page.evaluate(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); });
  await expect.poll(async () => (await dialog.boundingBox()).height).toBeGreaterThan(508 - 24);
});

test('recommendation 12: the landscape homepage fits one screen with the board behind the copy', async ({ page }) => {
  for (const [width, height] of LANDSCAPE) {
    await page.setViewportSize({ width, height }); await page.goto('/');
    const heading = page.getByRole('heading', { name: /Turn your mistakes/ }); await expect(heading).toBeVisible();
    const measured = await page.evaluate(() => { const rect = selector => document.querySelector(selector).getBoundingClientRect().toJSON(); return { pageHeight: document.documentElement.scrollHeight, pageWidth: document.documentElement.scrollWidth, copy: rect('.hero-copy'), stage: rect('.hero-stage') }; });
    expect(measured.pageHeight, `${width}x${height}`).toBeLessThanOrEqual(height); expect(measured.pageWidth).toBeLessThanOrEqual(width);
    expect(measured.stage.width).toBeCloseTo(width, 0);
    expect(measured.stage.top).toBeLessThanOrEqual(measured.copy.top);
    expect(measured.stage.bottom).toBeGreaterThanOrEqual(measured.copy.bottom);
    for (const name of ['Review my game', 'Analyze my chess life']) {
      const box = await page.locator('.hero-actions').getByRole('button', { name, exact: true }).boundingBox();
      expect(box.height).toBeGreaterThanOrEqual(44); expect(box.y + box.height).toBeLessThanOrEqual(height);
    }
  }
});

test('the landscape board and the open More menu meet automated WCAG A/AA checks in both themes', async ({ page }) => {
  const scan = async label => { const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect(result.violations.map(violation => `${violation.id}: ${violation.nodes[0].target}`), label).toEqual([]); };
  for (const theme of ['light', 'dark']) {
    await page.addInitScript(mode => localStorage.setItem('linea.appearance', mode), theme);
    await page.setViewportSize({ width: 844, height: 390 }); await sample(page); await openMoves(page); await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await scan(`landscape board, ${theme}`);
    // The move list is taller than a short panel: the keyboard must be able to reach what it scrolls to.
    await page.locator('.move-entry').last().focus(); await expect(page.locator('.move-entry').last()).toBeInViewport();
    await page.setViewportSize({ width: 667, height: 375 }); await page.getByRole('button', { name: 'More actions', exact: true }).click();
    await scan(`landscape menu, ${theme}`);
  }
});

test('a resize never scrolls the page sideways, even in the frame before the layout state updates', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await sample(page);
  for (const [width, height] of [[390, 844], [844, 390], [320, 568], [1024, 768], [667, 375], [390, 844]]) {
    await page.setViewportSize({ width, height });
    // Deliberately no wait: measure whatever the browser has laid out right now.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}x${height}`).toBeLessThanOrEqual(0);
  }
});

test('lesson boards stay clear of the header after scrolling on tablets', async ({ page }) => {
  for (const path of ['/openings/B20-e4-c5', '/gambits/kings-gambit']) {
    await page.goto(path);
    await page.getByRole('tab', { name: 'Lines' }).click();
    for (const height of [600, 1024]) {
      await page.setViewportSize({ width: 820, height });
      await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
      const board = await page.locator('.learn-board').boundingBox();
      const header = await page.locator('.site-header').boundingBox();
      expect(board.y).toBeGreaterThanOrEqual(Math.max(0, header.y + header.height));
      expect(board.y + board.height).toBeLessThanOrEqual(height + 1);
    }
  }
});
