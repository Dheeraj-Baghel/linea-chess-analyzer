import { test, expect } from '../browser/fixtures.js';

const name = 'ArchiveProbe';
const api = 'https://api.chess.com/pub/player/archiveprobe';
const index = `${api}/games/archives`;
const photo = 'https://images.chesscomfiles.com/uploads/v1/user/archive-probe.svg';
const months = ['2026/09', '2026/10', '2026/11'].map(month => `${api}/games/${month}`);
const button = (page, label) => page.getByRole('button', { name: label, exact: true });
const count = page => page.locator('.life-kpis strong').first();
const roast = page => page.getByRole('complementary', { name: /The Roast/i });
const waiting = (page, status) => page.getByText(new RegExp(`^${status} ·`));

async function setup(page, context) {
  const fixture = { listed: months.slice(0, 2), status: new Map(), hits: [], gate: null, avatar: false };
  fixture.calls = url => fixture.hits.filter(request => request === url).length;
  await context.route(photo, route => route.fulfill({ contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="18" fill="#b54320"/></svg>' }));
  await context.route(api + '**', async route => {
    const url = route.request().url();
    fixture.hits.push(url);
    if (url === index && fixture.gate) await fixture.gate.promise;
    const value = fixture.status.get(url);
    const status = (Array.isArray(value) ? value.shift() : value) || 200;
    const headers = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'retry-after' };
    if (status === 429) headers['retry-after'] = '120';
    if (status !== 200) return route.fulfill({ json: {}, status, headers });
    const m = months.indexOf(url);
    const games = Array.from({ length: 3 }, (_, i) => ({
      rules: 'chess', time_class: 'rapid', time_control: '600', rated: true,
      url: `https://www.chess.com/game/live/${674000 + m * 10 + i}`,
      end_time: Date.UTC(2026, m + 8, 12 + i, 12) / 1000,
      pgn: '[ECO "C20"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 1-0',
      white: { username: name, rating: 1300, result: 'win' },
      black: { username: `Opponent${m}${i}`, rating: 1300, result: 'resigned' },
    }));
    const json = url === index ? { archives: fixture.listed } : m >= 0 ? { games }
      : url === api && fixture.avatar ? { avatar: photo } : {};
    return route.fulfill({ json, headers });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/insights');
  await page.getByLabel('Chess.com username').fill(name);
  return fixture;
}

async function refresh(page) {
  await button(page, 'About this report').click();
  await expect(page.getByText(/^Last complete update:/)).toBeVisible();
  await button(page, 'Refresh report').click();
}

test('automatically recovers a temporary archive-list and month failure without refetching good months', async ({ page, context }) => {
  const source = await setup(page, context);
  source.status.set(index, [503, 200]);
  source.status.set(months[0], [503, 503, 200]);
  await button(page, 'Analyze my chess life').click();
  await expect(count(page)).toHaveText('6');
  await expect(roast(page)).toBeVisible();
  await expect(waiting(page, 'Partial report')).toHaveCount(0);
  expect(source.calls(index)).toBe(2);
  expect(months.map(source.calls)).toEqual([3, 1, 0]);
});

test('a persistent month failure leaves a partial report but does not suppress its profile photo', async ({ page, context }) => {
  const source = await setup(page, context);
  source.avatar = true;
  source.status.set(months[0], 503);
  await button(page, 'Analyze my chess life').click();
  await expect(waiting(page, 'Partial report')).toContainText('1 of 2 months');
  await expect(count(page)).toHaveText('3');
  await expect(page.locator('.chesscom-profile img')).toHaveAttribute('src', photo);
  await expect(roast(page)).toHaveCount(0);
  expect(source.hits.indexOf(api)).toBeGreaterThan(source.hits.lastIndexOf(months[0]));
  source.status.set(months[0], 200);
  await button(page, 'Retry missing months').click();
  await expect(count(page)).toHaveText('6');
  await expect(roast(page)).toBeVisible();
  expect(months.map(source.calls)).toEqual([4, 1, 0]);
});

test('a saved complete report survives a failed refresh and reload, then advances only when all expected months arrive', async ({ page, context }) => {
  const source = await setup(page, context);
  await button(page, 'Analyze my chess life').click();
  await expect(roast(page)).toBeVisible();
  await expect(count(page)).toHaveText('6');
  source.listed = [...months];
  source.status.set(months[2], 503);
  await refresh(page);
  await expect(waiting(page, 'Refresh incomplete')).toContainText('2 of 3 months');
  await expect(page.getByText(/Showing the last complete report from/)).toBeVisible();
  await expect(count(page)).toHaveText('6');
  await expect(roast(page)).toBeVisible();
  const stamp = await page.locator('.archive-status time').getAttribute('datetime');

  source.gate = Promise.withResolvers();
  try {
    await page.reload();
    await button(page, 'Resume last report in this tab').click();
    await expect(count(page)).toHaveText('6');
    await expect(roast(page)).toBeVisible();
    await expect(page.locator('.archive-status time')).toHaveAttribute('datetime', stamp);
  } finally {
    source.gate.resolve();
    source.gate = null;
  }
  await expect(waiting(page, 'Refresh incomplete')).toContainText('2 of 3 months');
  const oldCalls = months.slice(0, 2).map(source.calls);
  source.status.set(months[2], 200);
  await button(page, 'Retry missing months').click();
  await expect(count(page)).toHaveText('9');
  await expect(waiting(page, 'Refresh incomplete')).toHaveCount(0);
  expect(months.slice(0, 2).map(source.calls)).toEqual(oldCalls);

  // A silently shortened archive list must not publish a smaller “complete” report.
  source.listed = [months[2]];
  await refresh(page);
  await expect(waiting(page, 'Refresh incomplete')).toContainText('1 of 3 months');
  await expect(count(page)).toHaveText('9');
  await page.getByText('Archive details', { exact: true }).click();
  await expect(page.getByText(/previously known month/)).toHaveCount(2);
});

test('Retry-After pauses requests across a page reload and a saved report can still be opened', async ({ page, context }) => {
  const source = await setup(page, context);
  await button(page, 'Analyze my chess life').click();
  await expect(count(page)).toHaveText('6');
  source.status.set(index, 429);
  await refresh(page);
  await expect(page.getByText(/Chess.com paused requests/)).toBeVisible();
  const until = await page.evaluate(() => Number(localStorage.getItem('linea-insights-retry-at')));
  expect(until - Date.now()).toBeGreaterThan(110000);
  const attempts = source.hits.length;
  await page.reload();
  await expect(button(page, 'Analyze my chess life')).toBeDisabled();
  await button(page, 'Resume last report in this tab').click();
  await expect(count(page)).toHaveText('6');
  await expect(page.getByText(/Chess.com paused requests/)).toBeVisible();
  expect(source.hits).toHaveLength(attempts);
});