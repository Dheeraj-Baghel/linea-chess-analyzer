import { test, expect } from '../browser/fixtures.js';

// Phase 1C: Insights navigation. Audit 06 (header covers the chapter links) and
// audit 09 (/insights/ renders the homepage).
test.use({ reducedMotion: 'reduce' });
const api = 'https://api.chess.com/pub/player/navtester', archive = `${api}/games/2026/10`;
const games = Array.from({ length: 9 }, (_, index) => ({
  url: `https://www.chess.com/game/live/${223450 + index}`, end_time: Date.UTC(2026, 9, 3 + index, 14) / 1000,
  white: { username: index % 2 ? 'Rival' : 'NavTester', rating: 1200 + index, result: index % 2 ? 'checkmated' : 'win' },
  black: { username: index % 2 ? 'NavTester' : 'Rival', rating: 1200, result: index % 2 ? 'win' : 'checkmated' },
  pgn: `[White "${index % 2 ? 'Rival' : 'NavTester'}"]\n[Black "${index % 2 ? 'NavTester' : 'Rival'}"]\n[Result "${index % 2 ? '0-1' : '1-0'}"]\n\n${index % 2 ? '1. f3 e5 2. g4 Qh4# 0-1' : '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0'}`,
  rules: 'chess', time_control: '600+5', time_class: 'rapid',
}));
async function dashboard(page, context, path = '/insights') {
  await context.route(`${api}/**`, route => {
    const url = route.request().url();
    return route.fulfill({ json: url === `${api}/games/archives` ? { archives: [archive] } : url === archive ? { games } : {}, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto(path);
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('NavTester');
  await page.getByRole('button', { name: 'Analyze my chess life' }).click();
  await expect(page.getByRole('heading', { name: 'NavTester’s chess life' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Analysis sections' })).toBeVisible();
}
const chapters = ['Activity', 'Performance', 'Records', 'Accuracy', 'Time', 'Openings', 'Rivals', 'Pieces'];

for (const [width, height] of [[390, 844], [844, 390], [1440, 900]]) {
  test(`audit 06: chapter links sit under the header and every link works by pointer at ${width}×${height}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height }); await dashboard(page, context);
    const header = page.getByRole('navigation', { name: 'Insights controls' }), nav = page.getByRole('navigation', { name: 'Analysis sections' });
    for (const name of chapters) {
      const link = nav.getByRole('link', { name, exact: true });
      await link.scrollIntoViewIfNeeded();
      // A real pointer click: Playwright fails this if the header covers the link.
      await link.click();
      const heading = page.locator(`#life-${name}`);
      await expect(link).toHaveAttribute('aria-current', 'true');
      const bars = await page.evaluate(() => { const rect = selector => document.querySelector(selector).getBoundingClientRect().toJSON(); return { header: rect('.career-top'), nav: rect('.life-nav') }; });
      // The bars are stacked, not overlapping, and stay pinned.
      // (On a short landscape screen only the chapter links stay pinned.)
      if (height > 520) { expect(bars.header.top).toBe(0); expect(Math.abs(bars.nav.top - bars.header.bottom)).toBeLessThanOrEqual(1); }
      else { expect(bars.nav.top).toBe(0); expect(bars.header.bottom).toBeLessThanOrEqual(0); }
      // The chapter title is visible below both bars.
      const box = await heading.boundingBox();
      expect(box.y, `${name} title below the bars`).toBeGreaterThanOrEqual(bars.nav.bottom - 1);
      expect(box.y, `${name} title near the top`).toBeLessThan(bars.nav.bottom + 120);
      // The link under the pointer is the link itself, not the header.
      const hit = await link.evaluate(node => { const rect = node.getBoundingClientRect(); return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) === node; });
      expect(hit, `${name} link is on top`).toBe(true);
    }
    // Filters returns to the controls, clear of the header.
    await nav.getByRole('link', { name: '↑ Filters' }).scrollIntoViewIfNeeded(); await nav.getByRole('link', { name: '↑ Filters' }).click();
    const filters = await page.locator('#career-filters').boundingBox(), top = await header.boundingBox();
    expect(filters.y).toBeGreaterThanOrEqual(top.y + top.height - 1); if (height > 520) await expect(header.getByRole('link', { name: /Home/ })).toBeInViewport();
    await expect(nav.locator('[aria-current="true"]')).toHaveCount(0);
  });
}

test('audit 06: chapter links work from the keyboard and follow scrolling', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await dashboard(page, context);
  const nav = page.getByRole('navigation', { name: 'Analysis sections' });
  await nav.getByRole('link', { name: 'Records', exact: true }).focus(); await page.keyboard.press('Enter');
  await expect(nav.getByRole('link', { name: 'Records', exact: true })).toHaveAttribute('aria-current', 'true');
  // Scrolling by hand moves the marker; exactly one chapter is current.
  await page.locator('#life-Openings').evaluate(node => window.scrollTo(0, node.getBoundingClientRect().top + scrollY - 100));
  await expect(nav.getByRole('link', { name: 'Openings', exact: true })).toHaveAttribute('aria-current', 'true');
  await expect(nav.locator('[aria-current="true"]')).toHaveCount(1);
  // On a phone the bar scrolls sideways to keep the current chapter in view.
  const visible = await nav.getByRole('link', { name: 'Openings', exact: true }).evaluate(node => { const rect = node.getBoundingClientRect(); return rect.left >= 0 && rect.right <= innerWidth; });
  expect(visible).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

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
