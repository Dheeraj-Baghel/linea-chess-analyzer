import { test, expect } from '../browser/fixtures.js';
import AxeBuilder from '@axe-core/playwright';
import { chooseSection } from './insights-helpers.js';

// Phase 1E: Insights accessibility. Audit 10 (the calendar needs a mouse and
// sideways scrolling) and audit 11 (piece-map contrast and names).
test.use({ reducedMotion: 'reduce' });
const api = 'https://api.chess.com/pub/player/a11ytester';
const archives = ['2026/03', '2026/10'].map(month => `${api}/games/${month}`);
const game = (id, month, date, mine) => ({
  url: `https://www.chess.com/game/live/${id}`, end_time: Date.UTC(2026, month - 1, date, 14) / 1000,
  white: { username: mine ? 'A11yTester' : 'Rival', rating: 1200, result: mine ? 'win' : 'checkmated' }, black: { username: mine ? 'Rival' : 'A11yTester', rating: 1200, result: mine ? 'checkmated' : 'win' },
  pgn: `[White "${mine ? 'A11yTester' : 'Rival'}"]\n[Black "${mine ? 'Rival' : 'A11yTester'}"]\n[Result "${mine ? '1-0' : '0-1'}"]\n\n${mine ? '1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7# 1-0' : '1. f3 e5 2. g4 Qh4# 0-1'}`,
  rules: 'chess', time_control: '600+5', time_class: 'rapid',
});
const byMonth = { '2026/03': [game(1, 3, 5, true), game(2, 3, 5, false)], '2026/10': [game(3, 10, 3, true), game(4, 10, 3, true), game(5, 10, 9, false), game(6, 10, 21, true)] };
async function dashboard(page, context) {
  await context.route(url => url.href === api || url.href.startsWith(`${api}/`), route => {
    const url = route.request().url(), month = url.split('/').slice(-2).join('/');
    return route.fulfill({ json: url === api ? {} : url.endsWith('/archives') ? { archives } : { games: byMonth[month] || [] }, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/insights');
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('A11yTester');
  await page.getByRole('button', { name: 'Analyze my chess life' }).click();
  await expect(page.getByRole('navigation', { name: 'Analysis sections' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'About this report' })).toBeVisible();
}

async function checkContrastAndLabels(page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(result.violations.map(violation => `${violation.id}: ${violation.nodes.map(node => node.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
}

test('audit 10: every month and active day of the calendar opens from the keyboard', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await dashboard(page, context);
  await chooseSection(page, 'Activity', true);
  const months = page.getByRole('group', { name: 'Months of 2026' });
  await expect(months.getByRole('button')).toHaveCount(12);
  // Months without games are announced and cannot be opened.
  await expect(months.getByRole('button', { name: /no games in January 2026/ })).toBeDisabled();
  const october = months.getByRole('button', { name: /4 games on 3 days in October 2026/ });
  await expect(months.getByRole('button', { name: /2 games on 1 day in March 2026/ })).toBeEnabled();
  await october.focus(); await page.keyboard.press('Enter');
  await expect(october).toHaveAttribute('aria-expanded', 'true');
  const days = page.getByRole('group', { name: 'October 2026 by day' });
  await expect(days.getByRole('button')).toHaveText([/All of October · 4 games/, /3 October.*2 games/, /9 October.*1 games/, /21 October.*1 games/]);
  // Open one day without a pointer: its games appear in the supporting dialog.
  await days.getByRole('button', { name: /^3 October/ }).focus(); await page.keyboard.press('Enter');
  const drawer = page.locator('dialog.life-dialog[open]');
  await expect(drawer).toBeVisible(); await expect(drawer).toContainText('2026-10-03'); await expect(drawer).toContainText('Rival');
  await page.keyboard.press('Escape'); await expect(drawer).toBeHidden();
  await expect(days.getByRole('button', { name: /^3 October/ })).toBeFocused();
  // The metric switch keeps the same structure.
  await page.getByRole('button', { name: 'Playtime', exact: true }).first().click();
  await expect(months.getByRole('button', { name: /on 3 days in October 2026/ })).toBeVisible();
  // Pressing the month again closes its days.
  await months.getByRole('button').nth(9).click(); await expect(days).toHaveCount(0);
});

test('audit 10: on a phone the calendar opens at the latest active month and the scroll area is keyboard reachable', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await dashboard(page, context);
  await chooseSection(page, 'Activity');
  const calendar = page.getByRole('region', { name: 'Scrollable activity calendar' });
  await calendar.scrollIntoViewIfNeeded();
  const position = await calendar.evaluate(node => ({ left: node.scrollLeft, width: node.clientWidth, total: node.scrollWidth }));
  expect(position.total).toBeGreaterThan(position.width);
  // October is the tenth of twelve columns after a 38px gutter: it must be inside the visible window.
  const october = 38 + (position.total - 44) * 9.5 / 12;
  expect(october).toBeGreaterThan(position.left); expect(october).toBeLessThan(position.left + position.width);
  await calendar.focus(); await expect(calendar).toBeFocused();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await expect.poll(() => calendar.evaluate(node => node.scrollLeft)).toBeLessThan(position.left);
  // Choosing March brings March into view.
  await page.getByRole('group', { name: 'Months of 2026' }).getByRole('button', { name: /in March 2026/ }).click();
  await expect.poll(() => calendar.evaluate(node => { const march = 38 + (node.scrollWidth - 44) * 2.5 / 12; return march > node.scrollLeft && march < node.scrollLeft + node.clientWidth; })).toBe(true);
  for (const button of await page.getByRole('group', { name: 'Months of 2026' }).getByRole('button').all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const theme of ['light', 'dark']) {
  test(`audit 11: the Insights dashboard, piece map and calendar pass automated WCAG A/AA checks in ${theme} mode`, async ({ page, context }) => {
    await page.addInitScript(mode => localStorage.setItem('linea.appearance', mode), theme);
    await page.setViewportSize({ width: 390, height: 844 }); await dashboard(page, context);
    expect(await page.evaluate(() => document.documentElement.dataset.theme === 'dark')).toBe(theme === 'dark');
    await checkContrastAndLabels(page);
    await chooseSection(page, 'Activity');
    await page.getByRole('group', { name: 'Months of 2026' }).getByRole('button', { name: /in October 2026/ }).click();
    await checkContrastAndLabels(page);
    await chooseSection(page, 'Chessboard');
    // Squares are named by their visible text: the square, then its count.
    const board = page.locator('.square-board');
    await board.scrollIntoViewIfNeeded();
    await expect(board.getByRole('button', { name: /^f7 \d+ moves$/ })).toHaveCount(1);
    await expect(board.getByRole('button', { name: 'a1 0 moves', exact: true })).toHaveCount(1);
    await checkContrastAndLabels(page);
    // Measured, not assumed: every occupied square's ink against its own tile.
    const ratios = await board.evaluate(node => {
      const channel = value => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const luminance = colour => { const scale = colour.startsWith('color(') ? 255 : 1, [r, g, b] = colour.match(/[\d.]+/g).slice(0, 3).map(value => channel(Number(value) * scale)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      return [...node.querySelectorAll('button')].map(button => { const style = getComputedStyle(button), a = luminance(style.color), b = luminance(style.backgroundColor); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); });
    });
    expect(ratios).toHaveLength(64); expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
  });
}
