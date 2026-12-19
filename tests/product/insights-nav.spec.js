import { test, expect } from '../browser/fixtures.js';
import { chooseSection, dateButton, formatButton, reportNav } from './insights-helpers.js';

// Phase 1C: Insights navigation. Audit 06 (header covers the chapter links) and
// audit 09 (/insights/ renders the homepage).
test.use({ reducedMotion: 'reduce' });
const api = 'https://api.chess.com/pub/player/navtester', archive = `${api}/games/2026/10`;
const games = Array.from({ length: 9 }, (_, index) => ({
  url: `https://www.chess.com/game/live/${223450 + index}`, end_time: Date.UTC(2026, 9, 3 + index, 14) / 1000,
  white: { username: index % 2 ? 'Rival' : 'NavTester', rating: 1200 + index, result: index % 2 ? 'checkmated' : 'win' },
  black: { username: index % 2 ? 'NavTester' : 'Rival', rating: 1200, result: index % 2 ? 'win' : 'checkmated' },
  pgn: `[White "${index % 2 ? 'Rival' : 'NavTester'}"]\n[Black "${index % 2 ? 'NavTester' : 'Rival'}"]\n[Result "${index % 2 ? '0-1' : '1-0'}"]\n\n${index % 2 ? '1. f3 e5 2. g4 Qh4# 0-1' : '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0'}`,
  rules: 'chess', time_control: '600+5', time_class: 'rapid', accuracies: { white: 75, black: 65 },
}));
async function dashboard(page, context, path = '/insights', history = games) {
  await context.route(url => url.href === api || url.href.startsWith(`${api}/`), route => {
    const url = route.request().url();
    return route.fulfill({ json: url === `${api}/games/archives` ? { archives: [archive] } : url === archive ? { games: history } : {}, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto(path);
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('NavTester');
  const profileRequest = page.waitForRequest(api);
  await page.getByRole('button', { name: 'Analyze my chess life' }).click();
  await expect(page.getByRole('heading', { name: 'NavTester’s chess life' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Analysis sections' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'About this report' })).toBeVisible();
  await profileRequest;
}
const chapters = {
  Performance: ['Rating progression', 'Game results', 'White and Black', 'Time control performance', 'Endings', 'Time per move', 'Game length', 'Chess.com accuracy'],
  Openings: ['Opening explorer'],
  Records: ['Personal records', 'Streaks'],
  Activity: ['Activity calendar', 'Mode overview', 'Year by year', 'Playing habits', 'Rules and variants'],
  Patterns: ['Session length', 'After a result', 'What happens next?', 'Weekly rhythm', 'Day of week', 'Time of day'],
  Chessboard: ['Your chessboard', 'Piece activity', 'Castling'],
  Rivals: ['Rivalries', 'Opponent ratings'],
};
const controlsPosition = page => page.evaluate(() => ({
  scroll: window.scrollY,
  player: document.querySelector('.player-identity').getBoundingClientRect().top,
  filters: document.querySelector('.report-filters').getBoundingClientRect().top,
}));

for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900]]) {
  test(`chapter selection keeps the player header and filters in place at ${width}×${height}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height }); await dashboard(page, context);
    const header = page.getByRole('navigation', { name: 'Insights controls' }), nav = reportNav(page);
    await expect(page.locator('#life-Overview')).toBeVisible();
    await expect(page.locator('.card-host, canvas')).toHaveCount(0);
    const initial = await controlsPosition(page);
    expect(initial.scroll).toBe(0);
    const requested = [];
    context.on('request', r => requested.push(r.url()));
    for (const [name, titles] of Object.entries(chapters)) {
      await chooseSection(page, name);
      const heading = page.locator(`#life-${name}`);
      await expect(page.locator('.life-chapter')).toHaveCount(1);
      await expect(page.locator('.expand-title')).toHaveText(titles);
      const link = width === 320 ? nav.getByRole('combobox') : nav.locator('[aria-current=true]:visible');
      if (width === 320) await expect(link).toHaveValue(name);
      else await expect(link).toHaveText(name);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(await controlsPosition(page), name).toEqual(initial);
      const bar = await nav.boundingBox();
      const box = await heading.boundingBox();
      expect(box.y, `${name} title below the controls`).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
      // The link under the pointer is the link itself, not the header.
      const hit = await link.evaluate(node => { const rect = node.getBoundingClientRect(); return node.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)); });
      expect(hit, `${name} link is on top`).toBe(true);
    }
    // Both bars scroll away with the page instead of clipping the results.
    await chooseSection(page, 'Performance');
    const original = await nav.boundingBox();
    await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), original.y + original.height + 40);
    const scrolled = (await controlsPosition(page)).scroll;
    const moved = await nav.boundingBox();
    expect(moved.y).toBeCloseTo(original.y - scrolled);
    await expect(nav).not.toBeInViewport();
    await expect(header).not.toBeInViewport();
    await page.getByRole('link', { name: 'Back to filters', exact: true }).click();
    expect(await controlsPosition(page)).toEqual(initial);
    await expect(page.locator('#career-filters')).toBeFocused();
    await chooseSection(page, 'Overview');
    await expect(page.locator('.card-host, canvas')).toHaveCount(0);
    // Returning to Overview may bring its lazy local mascot into view, but
    // switching sections must not fetch data or other report resources.
    const origin = new URL(page.url()).origin;
    expect(requested.filter(url => {
      const { origin: host, pathname } = new URL(url);
      return host !== origin || !/^\/mascot\/coach-(king|knight|rook|bishop)\.webp$/.test(pathname);
    })).toEqual([]);
  });
}

test('keyboard selection keeps focus and Back restores the reading position after a detail link', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await dashboard(page, context);
  const nav = reportNav(page);
  const more = nav.getByRole('button', { name: /More sections/ });
  await more.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Tab');
  await expect(nav.getByRole('link', { name: 'Records' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(more).toBeFocused();
  await chooseSection(page, 'Patterns', true);
  await expect(more).toBeFocused();
  await expect(more).toHaveAttribute('aria-current', 'true');
  expect((await controlsPosition(page)).scroll).toBe(0);
  await page.evaluate(() => window.scrollTo({ top: document.querySelector('.life-nav').getBoundingClientRect().bottom + 5, behavior: 'instant' }));
  const jump = page.getByRole('link', { name: 'When you play', exact: true });
  await jump.focus();
  const readingPosition = (await controlsPosition(page)).scroll;
  expect(readingPosition).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  await expect(page.locator('#life-Rhythm')).toBeFocused();
  await page.goBack();
  await expect(page.locator('#life-Patterns')).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(readingPosition);
  await expect(nav.locator('[aria-current=true]:visible')).toHaveCount(1);
  await expect(more).not.toBeInViewport();
  await page.goForward();
  await expect(page.locator('#life-Rhythm')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('section and filter selections ease in only the results and respect reduced motion', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    window.reportMotions = [];
    Element.prototype.animate = function (frames, timing) {
      if (this.matches('.report-pane')) window.reportMotions.push({ frames, duration: timing.duration });
      return animate.call(this, frames, timing);
    };
  });
  await dashboard(page, context);
  const count = () => page.evaluate(() => window.reportMotions.length);
  const initial = await controlsPosition(page);
  expect(await count()).toBe(0);
  await chooseSection(page, 'Performance');
  await chooseSection(page, 'Openings');
  expect(await count()).toBe(2);
  await dateButton(page).click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  const motions = await page.evaluate(() => window.reportMotions);
  expect(motions).toEqual(Array.from({ length: 3 }, () => ({
    frames: [{ opacity: .25, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], duration: 220,
  })));
  expect(await controlsPosition(page)).toEqual(initial);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await chooseSection(page, 'Overview');
  expect(await count()).toBe(3);
  expect(await controlsPosition(page)).toEqual(initial);
});

test('format and date updates do not replay a jump when the selected data empties and returns', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const blitz = { ...games[0], url: 'https://www.chess.com/game/live/223999', time_class: 'blitz', time_control: '180' };
  await dashboard(page, context, '/insights#life-Performance', [...games, blitz]);
  const section = page.locator('#life-Performance');
  await expect(section).toBeFocused(); // An explicit link still jumps to its destination.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const initial = await controlsPosition(page);
  await formatButton(page).click();
  await page.getByRole('group', { name: 'Report formats' }).getByRole('button', { name: 'Blitz' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('.player-meta')).toContainText('9 games');
  expect((await controlsPosition(page)).scroll).toBe(0);
  await expect(formatButton(page)).toBeFocused();

  await dateButton(page).click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await page.getByLabel('From', { exact: true }).fill('2100-01-01');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('.range-empty')).toContainText('No games in this range');
  expect((await controlsPosition(page)).scroll).toBe(0);
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await expect(section).toBeVisible();
  await expect(page.locator('.player-meta')).toContainText('10 games');
  expect(await controlsPosition(page)).toEqual(initial);
});

for (const [hash, target] of [['Time', 'Time'], ['Accuracy', 'Accuracy'], ['Pieces', 'Chessboard']]) {
  test(`legacy life-${hash} deep link resolves after import without losing query or hash`, async ({ page, context }) => {
    await dashboard(page, context, `/insights/?from=test#life-${hash}`);
    const title = page.locator(`#life-${target}`);
    await expect(title).toBeInViewport();
    await expect(title).toBeFocused();
    const bar = await reportNav(page).boundingBox();
    expect((await title.boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
    expect(new URL(page.url()).search + new URL(page.url()).hash).toBe(`?from=test#life-${hash}`);
  });
}

test('audit 09: /insights/ opens Insights, keeps its query and hash, and survives a reload', async ({ page }) => {
  await page.goto('/insights/?from=share#top');
  await expect(page.getByRole('heading', { name: /Your life in chess/ })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Chess.com username' })).toBeVisible();
  expect(new URL(page.url()).pathname + new URL(page.url()).search + new URL(page.url()).hash).toBe('/insights?from=share#top');
  await page.reload(); await expect(page.getByRole('heading', { name: /Your life in chess/ })).toBeVisible();
  // The same rule applies to the other pages.
  await page.goto('/sample/'); await expect(page.getByRole('gridcell')).toHaveCount(64); expect(new URL(page.url()).pathname).toBe('/sample');
  await page.goto('/'); await expect(page.getByRole('heading', { name: /Turn your mistakes/ })).toBeVisible();
});
