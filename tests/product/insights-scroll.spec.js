import { test, expect } from '../browser/fixtures.js';
import { chooseSection, dateButton } from './insights-helpers.js';

const api = 'https://api.chess.com/pub/player/scrolltester';
const archive = `${api}/games/2026/10`;
const games = Array.from({ length: 7 }, (_, index) => ({
  url: `https://www.chess.com/game/live/${123450 + index}`,
  end_time: Date.UTC(2026, 9, 3 + index, 14) / 1000,
  white: { username: 'ScrollTester', rating: 1200 + index, result: 'win' },
  black: { username: 'FixtureOpponent', rating: 1200, result: 'checkmated' },
  pgn: '[White "ScrollTester"]\n[Black "FixtureOpponent"]\n[Result "1-0"]\n\n1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0',
  rules: 'chess', time_control: '600+5', time_class: 'rapid',
}));

const navbar = page => page.getByRole('navigation', { name: 'Insights controls' });
const scroll = page => page.evaluate(() => scrollY);
const wheel = page => navbar(page).evaluate(node => {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaMode: 1, deltaY: 12 });
  node.dispatchEvent(event);
  return { handled: event.defaultPrevented, immediate: scrollY };
});

async function loadDashboard(page, context, { ready, previousYear = false, unavailable = false } = {}) {
  const older = `${api}/games/2025/10`;
  await context.route(url => url.href === api || url.href.startsWith(`${api}/`), async route => {
    const url = route.request().url();
    if (url === archive && ready) await ready;
    if (url === older && unavailable) return route.fulfill({ status: 503, json: {}, headers: { 'access-control-allow-origin': '*' } });
    const json = url === `${api}/games/archives` ? { archives: previousYear || unavailable ? [older, archive] : [archive] }
      : url === archive ? { games } : url === older ? { games: [{ ...games[0], url: 'https://www.chess.com/game/live/123480', end_time: Date.UTC(2025, 9, 3, 14) / 1000 }] } : {};
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/insights');
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('ScrollTester');
  await page.getByRole('button', { name: 'Analyze my chess life' }).click();
  await expect(page.getByRole('heading', { name: 'ScrollTester’s chess life' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change player' })).toBeEnabled();
  await expect(page.locator('#career-filters')).toBeAttached();
  await expect(page.locator('.career-entry-illustration')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Inside your report' })).toHaveCount(0);
}

test('an unavailable month keeps coverage and recovery visible beside the totals', async ({ page, context }) => {
  await loadDashboard(page, context, { unavailable: true });
  await expect(page.getByText(/^Partial report/)).toContainText('1 of 2 months loaded');
  await expect(page.getByRole('button', { name: 'Retry missing months' })).toBeVisible();
  await expect(page.locator('.overview-roast, .story-preview')).toHaveCount(0);
});

test('Insights hands off its skeleton and glides between date and calendar choices', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const { promise: waitForArchive, resolve } = Promise.withResolvers();
  const loading = loadDashboard(page, context, { ready: waitForArchive, previousYear: true });
  const placeholder = page.locator('[data-loading-surface="insights"]');
  try {
    await expect(placeholder).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  } finally { resolve(); }
  await loading;
  await expect(placeholder).toHaveCount(0);

  await dateButton(page).click();
  const dates = page.getByRole('group', { name: 'Date range' });
  const thumb = dates.locator('.glide-pill');
  const initialY = (await thumb.boundingBox()).y;
  const custom = dates.getByRole('button', { name: 'Custom', exact: true });
  await custom.click();
  await expect(custom).toHaveAttribute('aria-pressed', 'true');
  // In the compact menu All time and Custom share a column, not a row.
  await expect.poll(async () => (await thumb.boundingBox()).y).not.toBe(initialY);
  await expect.poll(async () => Math.abs((await thumb.boundingBox()).y - (await custom.boundingBox()).y)).toBeLessThan(2);
  await expect.poll(async () => Math.abs((await thumb.boundingBox()).x - (await custom.boundingBox()).x)).toBeLessThan(2);

  await page.keyboard.press('Escape');
  await expect(dateButton(page)).toBeFocused();
  await chooseSection(page, 'Activity');
  const year = page.getByRole('combobox', { name: 'Calendar year' });
  await expect(year).toHaveValue('2026');
  await year.selectOption('2025');
  await expect(year).toHaveValue('2025');
  const controls = page.getByRole('group', { name: 'Calendar metric' });
  const playtime = controls.getByRole('button', { name: 'Playtime' });
  await playtime.click();
  await expect(playtime).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => Math.abs((await controls.locator('.glide-pill').boundingBox()).x - (await playtime.boundingBox()).x)).toBeLessThan(2);
});

test('the entry illustration is hero-sized on desktop and stacks below the form on phones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 768 });
  await page.goto('/insights');
  const art = page.locator('.career-entry-illustration');
  const form = page.locator('.career-entry form');
  const title = page.getByRole('heading', { name: 'Your life in chess.' });
  await expect(page.getByRole('heading', { name: 'Inside your report' })).toBeInViewport();
  await expect(page.locator('.career-preview li')).toHaveCount(3);
  await expect(page.locator('.career-preview li b')).toHaveText(['Your rating', 'Your results', 'Your openings']);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(r => /CareerReport|echarts/.test(r.name)))).toBe(false);
  await expect(page.getByText(/Summaries cached on this device/)).toHaveCount(0);
  await expect(art).toBeVisible();
  await art.evaluate(image => image.decode());
  expect(await art.evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  const [wideArt, wideForm, wideTitle] = await Promise.all([art.boundingBox(), form.boundingBox(), title.boundingBox()]);
  expect(wideArt.width).toBeGreaterThan(650);
  expect(wideArt.x - (wideTitle.x + wideTitle.width)).toBeGreaterThan(40);
  expect(wideArt.y).toBeLessThan(wideForm.y + wideForm.height);

  await page.setViewportSize({ width: 390, height: 844 });
  const [phoneArt, phoneForm] = await Promise.all([art.boundingBox(), form.boundingBox()]);
  expect(phoneArt.y).toBeGreaterThanOrEqual(phoneForm.y + phoneForm.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await expect(page.getByRole('textbox', { name: 'Chess.com username' })).toBeInViewport();
});

test('the loaded Insights dashboard eases wheel scrolling and keeps its icon-only theme control', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await loadDashboard(page, context);
  const mode = navbar(page).getByRole('button', { name: /Switch to (dark|light) mode/ });
  await expect(mode).toHaveText('');
  await expect(mode.locator('svg.lucide-moon')).toBeVisible();
  expect(await page.locator('html').evaluate(node => getComputedStyle(node).scrollBehavior)).toBe('smooth');

  // The new Overview may fit in one screen. Use a longer section to test wheel easing.
  await chooseSection(page, 'Performance');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const result = await wheel(page);
  expect(result.handled).toBe(true);
  expect(result.immediate).toBeLessThan(192);
  await expect.poll(() => scroll(page)).toBe(192);
  expect((await navbar(page).boundingBox()).y).toBe(-192);
  await page.getByRole('link', { name: 'Back to filters', exact: true }).click();
  await expect.poll(() => scroll(page)).toBe(0);
  await mode.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(mode.locator('svg.lucide-sun')).toBeVisible();
  expect(await scroll(page)).toBe(0);
  await page.reload();
  await expect(mode).toHaveAccessibleName('Switch to light mode');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('reduced motion leaves Insights scrolling native without headers covering mobile results', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await loadDashboard(page, context);
  expect(await page.locator('html').evaluate(node => getComputedStyle(node).scrollBehavior)).toBe('auto');
  expect((await wheel(page)).handled).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 260));
  expect(await scroll(page)).toBe(260);
  expect((await navbar(page).boundingBox()).y).toBe(-260);
  await expect(page.getByRole('navigation', { name: 'Analysis sections' })).not.toBeInViewport();
});
