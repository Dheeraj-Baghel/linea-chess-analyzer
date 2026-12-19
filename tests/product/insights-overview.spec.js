import { test, expect } from '../browser/fixtures.js';
import { chooseSection, dateButton, formatButton } from './insights-helpers.js';

test.use({ reducedMotion: 'reduce' });
const api = 'https://api.chess.com/pub/player/';
const months = ['2026/06', '2026/07'];
const cards = page => page.locator('.format-card');
const metrics = page => page.locator('.result-band strong');
const drawer = page => page.locator('.game-drawer');
const storyCard = page => page.getByRole('region', { name: 'Your chess story' });
const close = async page => { await page.keyboard.press('Escape'); await expect(drawer(page)).toHaveCount(0); };

function game(index, options = {}) {
  const { player = 'Example', win = true, eco = 'B10', rating = 900 + index, format = 'rapid' } = options;
  const hour = (index % 18 + 1).toString().padStart(2, '0');
  return {
    url: `https://www.chess.com/game/live/${500000 + index}`,
    time_class: format, time_control: '600', rules: 'chess', rated: options.rated ?? true,
    end_time: Date.UTC(2026, 6, 12, Number(hour), 10) / 1000 + index,
    pgn: `[UTCDate "2026.07.12"]\n[UTCTime "${hour}:00:00"]\n[ECO "${eco}"]\n[Opening "${eco === 'B10' ? 'Caro-Kann Defense' : 'London System'}"]\n\n1. e4 c6 2. d4 d5 ${win ? '0-1' : '1-0'}`,
    white: { username: `Other${index}`, rating: 932, result: win ? 'resigned' : 'win' },
    black: { username: player, rating, result: win ? 'win' : 'resigned' },
  };
}

const sample = [
  ...Array.from({ length: 12 }, (_, i) => game(i, { eco: i < 8 ? 'B10' : 'D02', win: ![1, 3, 10].includes(i) })),
  game(12, { format: 'blitz', win: false, rating: 1100 }), game(13, { format: 'blitz', rating: 1068 }),
  game(14, { format: 'bullet' }),
];

async function load(page, context, games = sample, hold) {
  await context.route(api + '**', async route => {
    const url = route.request().url();
    const player = url.slice(api.length).split('/')[0];
    const archives = (hold ? months : months.slice(1)).map(month => `${api}${player}/games/${month}`);
    if (hold && url === archives[0]) await hold;
    const list = player === 'another' ? [game(23, { player: 'Another', format: 'daily' })] : games;
    const json = url === api + player ? {} : url.endsWith('/archives') ? { archives } : url.endsWith('/07') ? { games: list } : { games: [] };
    await route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('/insights');
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('Example');
  const profileRequest = !hold && page.waitForRequest(api + 'example');
  await page.getByRole('button', { name: 'Analyze my chess life' }).click();
  if (!hold) {
    await expect(page.getByRole('button', { name: 'About this report' })).toBeVisible();
    await profileRequest;
  }
}

test('profile link sits before the name, and a slow or broken avatar cannot block the report', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const photo = 'https://images.chesscomfiles.com/uploads/v1/user/example.svg';
  const broken = 'https://images.chesscomfiles.com/uploads/v1/user/another.png';
  const metadata = Promise.withResolvers(), imageFailure = Promise.withResolvers();
  const profile = avatar => ({ json: { avatar }, headers: { 'access-control-allow-origin': '*' } });
  await page.route(api + 'example', async route => { await metadata.promise; await route.fulfill(profile(photo)); });
  await page.route(api + 'another', route => route.fulfill(profile(broken)));
  await page.route(photo, route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#277554"/></svg>' }));
  await page.route(broken, async route => { await imageFailure.promise; await route.fulfill({ status: 404 }); });
  try {
    await load(page, context);
    const link = page.getByRole('link', { name: /Example’s Chess\.com profile/ });
    await expect(link).toHaveAttribute('href', 'https://www.chess.com/member/example');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveText('EX');
    await expect(metrics(page).first()).toHaveText('15');
    const box = await link.boundingBox();
    const name = await page.locator('.player-identity h1').boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThan(name.x);
    metadata.resolve();
    const avatar = link.locator('img');
    await expect(avatar).toHaveAttribute('src', photo);
    await avatar.evaluate(img => img.decode());

    await page.getByRole('button', { name: 'Change player' }).click();
    await page.getByRole('textbox', { name: 'Chess.com username' }).fill('Another');
    await page.getByRole('button', { name: 'Load player' }).click();
    const next = page.getByRole('link', { name: /Another’s Chess\.com profile/ });
    await expect(next).toHaveAttribute('href', 'https://www.chess.com/member/another');
    await expect(next.locator('img')).toHaveAttribute('src', broken);
    imageFailure.resolve();
    await expect(next).toHaveText('AN');
    await expect(next.locator('img')).toHaveCount(0);
    await expect(metrics(page).first()).toHaveText('1');
  } finally { metadata.resolve(); imageFailure.resolve(); }
});

test('summary and story open exact games; Back and Escape restore the trigger and section', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, context);
  const requests = [];
  context.on('request', request => requests.push(request.url()));
  await expect(page.locator('.player-meta')).toContainText('15 games');
  await expect(metrics(page)).toHaveText(['15', '73%', '6 wins', '2h 32m']);
  const links = drawer(page).getByRole('link');
  for (const [label, count] of [[/Games 15/, 15], [/Win rate/, 11], [/Best streak/, 6], [/Playtime/, 15], ['4 losses', 4]]) {
    await page.locator('.result-band').getByRole('button', { name: label }).click();
    await expect(links).toHaveCount(count);
    await close(page);
  }
  const view = page.getByRole('button', { name: 'View 2 losses' });
  await expect(view).toBeInViewport({ ratio: 1 });
  await view.focus();
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  await expect(links).toHaveCount(2);
  expect(await links.evaluateAll(nodes => nodes.map(a => a.href))).toEqual([sample[3].url, sample[1].url]);
  await page.goBack();
  await expect(drawer(page)).toHaveCount(0);
  await expect(view).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.goForward();
  await expect(links).toHaveCount(2);
  await close(page);

  const card = storyCard(page), position = card.locator('.story-position');
  const previous = card.getByRole('button', { name: 'Previous story' });
  const next = card.getByRole('button', { name: 'Next story' });
  await expect(card.getByRole('button', { name: /^All \d+ stories$/ })).toHaveCount(0);
  await expect(position).toHaveText('1 of 3');
  await expect(previous).toBeDisabled();
  const height = (await card.boundingBox()).height;
  await next.click();
  await expect(position).toHaveText('2 of 3');
  await expect(card.getByRole('heading', { level: 3 })).toHaveText('Rapid: 900 to 911');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await card.boundingBox()).height).toBeCloseTo(height);
  const rapid = card.getByRole('button', { name: 'View Rapid games' });
  await rapid.click();
  await expect(links).toHaveCount(12);
  expect(await links.evaluateAll(nodes => nodes.map(a => a.href))).toEqual(sample.slice(0, 12).reverse().map(game => game.url));
  await page.goBack();
  await expect(rapid).toBeFocused();
  await expect(position).toHaveText('2 of 3');

  await next.focus();
  await page.keyboard.press('ArrowRight');
  await expect(position).toHaveText('3 of 3');
  await expect(card.getByRole('status')).toHaveText('Story 3 of 3: Six wins in a row');
  await expect(next).toBeDisabled();
  await expect(next).toBeFocused();
  const streak = card.getByRole('button', { name: 'View streak' });
  await streak.click();
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll(nodes => nodes.map(a => a.href))).toEqual(sample.slice(4, 10).reverse().map(game => game.url));
  await close(page);
  await expect(streak).toBeFocused();
  await previous.click();
  await expect(position).toHaveText('2 of 3');
  expect(requests).toEqual([]);
});

test('the illustrated Roast shows one joke, cycles, opens evidence, and resets with date or player', async ({ page, context }) => {
  await load(page, context);
  const roast = page.getByRole('complementary', { name: /the roast/i });
  const next = roast.getByRole('button', { name: 'Next roast' });
  const counter = roast.locator('.roast-count');
  const headline = roast.getByRole('heading', { level: 3 });
  const evidence = roast.getByRole('button', { name: 'View 6 games' });
  await expect(page.getByRole('link', { name: 'View records', exact: true })).toHaveCount(0);
  await expect(counter).toHaveText('1 of 2');
  await expect(headline).toHaveCount(1);
  await expect(roast.locator('.roast-stat')).toHaveText('You won 6 games in a row.');
  await expect(roast.locator('img')).toHaveAttribute('src', '/mascot/coach-king.webp');
  const first = await headline.innerText();
  for (const [width, height, mascotWidth] of [[1440, 900, 92], [390, 844, 64]]) {
    await page.setViewportSize({ width, height });
    const overview = await page.locator('#life-Overview').boundingBox();
    const box = await roast.boundingBox();
    expect(box.x).toBeCloseTo(overview.x);
    expect(box.width).toBeCloseTo(width === 390 ? overview.width : 756);
    expect((await roast.locator('img').boundingBox()).width).toBeCloseTo(mascotWidth);
    expect((await evidence.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect((await next.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await evidence.click();
  const links = drawer(page).getByRole('link');
  await expect(links).toHaveCount(6);
  expect(await links.evaluateAll(nodes => nodes.map(a => a.href))).toEqual(sample.slice(4, 10).reverse().map(game => game.url));
  await close(page);
  await expect(evidence).toBeFocused();
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(counter).toHaveText('2 of 2');
  await expect(headline).toHaveCount(1);
  await expect(roast.locator('.roast-stat')).toContainText('Caro-Kann Defense in 8 of 12 Rapid games as Black.');
  await expect(next).toBeFocused();
  expect(await roast.locator('.roast-body').evaluate(node => getComputedStyle(node).animationName)).toBe('none');
  await roast.getByRole('button', { name: 'View 8 games' }).click();
  await expect(drawer(page).locator('.game-evidence-note')).toContainText('can include several variations');
  await expect(links).toHaveCount(8);
  expect(await links.evaluateAll(nodes => nodes.map(a => a.href))).toEqual(sample.slice(0, 8).reverse().map(game => game.url));
  await page.goBack();
  await expect(drawer(page)).toHaveCount(0);
  await expect(counter).toHaveText('2 of 2');

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await next.click();
  await expect(counter).toHaveText('1 of 2');
  await expect(headline).toHaveText(first);
  expect(await roast.locator('.roast-body').evaluate(node => getComputedStyle(node).animationDuration)).toBe('0.2s');
  await next.click();
  await dateButton(page).click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(counter).toHaveText('1 of 2');

  await context.route(api + 'newroster**', route => {
    const baseUrl = api + 'newroster', url = route.request().url(), archive = baseUrl + '/games/2026/07';
    const json = url.endsWith('/archives') ? { archives: [archive] } : url === archive
      ? { games: sample.map(game => ({ ...game, black: { ...game.black, username: 'NewRoster' } })) } : {};
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  await next.click();
  await page.getByRole('button', { name: 'Change player' }).click();
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('NewRoster');
  await page.getByRole('button', { name: 'Load player' }).click();
  await expect(page.locator('.player-identity h1')).toContainText('NewRoster');
  await expect(counter).toHaveText('1 of 2');
});

test('one eligible roast has no counter or Next button', async ({ page, context }) => {
  await load(page, context, sample.slice(4, 10));
  const roast = page.getByRole('complementary', { name: /the roast/i });
  await expect(roast.locator('.roast-stat')).toHaveText('You won 6 games in a row.');
  await expect(roast.locator('.roast-count')).toHaveCount(0);
  await expect(roast.getByRole('button')).toHaveText(['View 6 games']);
});

test('the Roast visits every eligible joke even when there are more than four', async ({ page, context }) => {
  const timeLosses = [15, 16, 17].map(i => {
    const g = game(i, { format: 'bullet', win: false });
    return { ...g, black: { ...g.black, result: 'timeout' } };
  });
  const quick = game(18, { format: 'bullet' });
  const mate = { ...quick, pgn: '1. f3 e5 2. g4 Qh4# 0-1', white: { ...quick.white, result: 'checkmated' } };
  await load(page, context, [...sample, ...timeLosses, mate, game(19, { format: 'blitz', rating: 600 })]);
  const roast = page.getByRole('complementary', { name: /the roast/i });
  const counter = roast.locator('.roast-count'), next = roast.getByRole('button', { name: 'Next roast' });
  const headline = roast.getByRole('heading', { level: 3 }), seen = [];
  for (let i = 1; i <= 5; i++) {
    await expect(counter).toHaveText(`${i} of 5`);
    await expect(headline).toHaveCount(1);
    seen.push(await headline.innerText());
    await next.click();
  }
  expect(new Set(seen).size).toBe(5);
  await expect(counter).toHaveText('1 of 5');
  await expect(headline).toHaveText(seen[0]);
});

test('story navigation follows the generated list and resets with the filters', async ({ page, context }) => {
  const flatRatings = sample.map(item => ({ ...item, black: { ...item.black, rating: 950 } }));
  await load(page, context, flatRatings);
  const card = storyCard(page), position = card.locator('.story-position');
  const next = card.getByRole('button', { name: 'Next story' });
  await expect(position).toHaveText('1 of 2');
  await next.click();
  await expect(position).toHaveText('2 of 2');
  await expect(next).toBeDisabled();
  await expect(card.getByRole('heading', { level: 3 })).toHaveText('Six wins in a row');

  await cards(page).nth(1).click();
  await expect(next).toHaveCount(0);
  await expect(position).toHaveCount(0);
  await expect(card.getByRole('heading', { level: 3 })).toHaveText('Explore your games');
  await expect(card.getByRole('button', { name: 'View games' })).toBeVisible();
  await page.getByRole('button', { name: 'All formats', exact: true }).click();
  await expect(position).toHaveText('1 of 2');
});

test.describe('touch story navigation', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('horizontal swipes page the card while a vertical swipe scrolls the dashboard', async ({ page, context, browserName }) => {
    test.skip(browserName !== 'chromium', 'Uses Chromium native touch events via CDP.');
    await load(page, context);
    const card = storyCard(page), position = card.locator('.story-position');
    const track = card.getByRole('group', { name: 'Story slides' });
    await track.scrollIntoViewIfNeeded();
    const session = await context.newCDPSession(page);
    const swipe = async (horizontal, direction) => {
      const { x, y, width, height } = await track.boundingBox();
      const start = { x: x + width * (horizontal ? direction < 0 ? .88 : .12 : .5), y: y + height * .64 };
      const point = i => ({ x: start.x + (horizontal ? direction * width * .76 * i / 8 : 0), y: start.y - (horizontal ? 0 : i * 12) });
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0)] });
      for (let i = 1; i <= 8; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(i)] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const pageY = () => page.evaluate(() => window.scrollY);
    const snappedTo = index => expect.poll(() => track.evaluate((node, i) => Math.abs(node.scrollLeft - i * node.clientWidth), index)).toBeLessThan(2);
    const y = await pageY();
    await swipe(true, -1);
    await expect(position).toHaveText('2 of 3');
    await snappedTo(1);
    await expect(card.getByRole('button', { name: 'View Rapid games' })).toBeVisible();
    expect(await pageY()).toBe(y);

    await swipe(true, 1);
    await expect(position).toHaveText('1 of 3');
    await snappedTo(0);
    expect(await pageY()).toBe(y);
    await swipe(false, -1);
    await expect.poll(pageY).toBeGreaterThan(y);
    await expect(position).toHaveText('1 of 3');
    await session.detach();
  });
});

test('format cards, preview selector, multi-select, presets, empty range and new player keep scopes separate', async ({ page, context }) => {
  await load(page, context);
  const requests = [];
  context.on('request', request => requests.push(request.url()));
  await expect(cards(page)).toHaveCount(3);
  await expect(cards(page).first()).toContainText('911');
  const preview = page.getByLabel('Rating preview format');
  await expect(preview).toHaveValue('rapid');
  await preview.selectOption('blitz');
  await expect(page.locator('.rating-summary')).toContainText('−32');
  await expect(metrics(page).first()).toHaveText('15');
  await expect(storyCard(page).locator('.story-slide[aria-hidden=false] .story-category')).toContainText('Rapid');
  await cards(page).nth(1).click();
  await expect(cards(page)).toHaveCount(3);
  await expect(metrics(page).first()).toHaveText('2');
  await expect(page.locator('.story-preview')).not.toContainText('Rapid');
  await expect(page.locator('.story-actions button')).toHaveCount(1);
  await formatButton(page).click();
  await page.getByRole('group', { name: 'Report formats' }).getByRole('button', { name: 'Bullet' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(metrics(page).first()).toHaveText('3');
  await chooseSection(page, 'Performance');
  await expect(page.getByText('Chess.com didn’t provide accuracy for these games.')).toBeVisible();
  await expect(page.locator('.life-foot').first()).toContainText('blitz + bullet');
  await chooseSection(page, 'Overview');
  await expect(metrics(page).first()).toHaveText('3');
  await page.getByRole('button', { name: 'All formats', exact: true }).click();
  await expect(metrics(page).first()).toHaveText('15');
  await dateButton(page).click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await page.getByLabel('From', { exact: true }).fill('2100-01-01');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(cards(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(metrics(page).first()).toHaveText('15');
  await cards(page).first().click();
  await expect(metrics(page).first()).toHaveText('12');
  expect(requests).toEqual([]);
  await page.getByRole('button', { name: 'Change player' }).click();
  await page.getByRole('textbox', { name: 'Chess.com username' }).fill('Another');
  await page.getByRole('button', { name: 'Load player' }).click();
  await expect(page.locator('.player-identity h1')).toContainText('Another');
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText('Daily');
  await expect(page.locator('.format-value b')).toHaveCount(0);
  await expect(page.locator('.rating-single')).toContainText('One recorded rating');
  await expect(metrics(page).last()).toHaveText('—');
});

test('missing ratings lead with results; no invented trends or zero playtime', async ({ page, context }) => {
  await load(page, context, [game(0, { rated: false, format: 'daily' })]);
  await expect(page.locator('.rating-preview,.format-spark,.overview-roast')).toHaveCount(0);
  await expect(page.getByText(/No rated standard games/)).toBeVisible();
  expect((await page.locator('.result-band').boundingBox()).y).toBeLessThan((await cards(page).boundingBox()).y);
  await expect(metrics(page).last()).toHaveText('—');
});

test('provisional totals do not reveal a story or rankings while an archive is loading', async ({ page, context }) => {
  const hold = Promise.withResolvers();
  try {
    await load(page, context, sample, hold.promise);
    await expect(page.getByText(/Provisional · 15 games/)).toBeVisible();
    await expect(page.locator('.story-preview, .overview-roast, .life-grid, .rating-preview')).toHaveCount(0);
    await expect(metrics(page).nth(2)).toHaveText('—');
  } finally { hold.resolve(); }
  await expect(page.getByRole('button', { name: 'View 2 losses' })).toBeVisible();
});

test('one month is a real game series, keyboard and pointer both open individual games', async ({ page, context }) => {
  await load(page, context);
  const plot = page.locator('.rating-plot');
  await expect(page.locator('.rating-axis')).toContainText('Game 1');
  await expect(plot).toHaveAccessibleName(/Game-by-game/);
  await plot.focus(); await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  await expect(drawer(page).getByRole('link')).toHaveAttribute('href', sample[1].url);
  await close(page);
  const box = await plot.boundingBox();
  await plot.click({ position: { x: box.width - 2, y: 22 } });
  await expect(drawer(page).getByRole('link')).toHaveAttribute('href', sample[11].url);
  await close(page);
  const zoom = page.getByRole('button', { name: 'Expand rating preview' });
  await zoom.click(); await expect(page.locator('.expanded-preview')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(zoom).toBeFocused();
  await page.getByRole('link', { name: 'Career replay' }).click();
  await expect(page.getByRole('button', { name: 'Play replay' })).toBeDisabled();
  await expect(page.getByText(/Monthly playback needs/)).toBeVisible();
});

test('large histories keep inactive charts unmounted, with a compact month-end series and working replay', async ({ page, context }) => {
  // One synthetic response lets us exercise thousands of observations without
  // relying on a particular user's archive or connecting to a provider.
  const many = Array.from({ length: 6000 }, (_, i) => ({
    ...game(i, { rating: 1020 + i % 38, win: i % 3 !== 0 }),
    end_time: Date.UTC(2019, 0, 1) / 1000 + i * 36000,
  }));
  await load(page, context, many);
  await expect(metrics(page).first()).toHaveText('6,000');
  await expect(page.locator('.card-host, canvas')).toHaveCount(0);
  await expect(page.locator('.rating-plot')).toHaveAccessibleName(/Month-end/);
  const commands = await page.locator('.rating-plot path').last().getAttribute('d');
  expect(commands.split('L').length).toBeGreaterThan(70);
  expect(commands.split('L').length).toBeLessThan(90);
  await page.getByRole('link', { name: 'Career replay' }).click();
  const slider = page.getByRole('slider', { name: 'Replay month' });
  await slider.focus(); await page.keyboard.press('Home');
  await expect(slider).toHaveValue('0');
  await page.getByRole('button', { name: 'Play replay' }).click();
  await expect.poll(() => slider.inputValue()).not.toBe('0');
  await page.getByRole('button', { name: 'Pause replay' }).click();
  await page.locator('.journey .month-link').click();
  await expect(drawer(page)).toBeVisible();
  await close(page);
  await page.getByRole('button', { name: 'Latest month' }).click();
  await expect(slider).toHaveValue(await slider.getAttribute('max'));
});

test('report controls and ratings stay within the viewport with enlarged text and an extra format', async ({ page, context }) => {
  await load(page, context, [...sample, game(15, { format: 'daily', rating: 1890 })]);
  await expect(cards(page)).toHaveCount(4);
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const size of [14, 28]) {
      await page.evaluate(px => { document.documentElement.style.fontSize = `${px}px`; }, size);
      const clipped = await page.evaluate(() => {
        const controls = [...document.querySelectorAll('.format-value strong, .result-band strong, .life-overview :is(button,a,select), .career-top button, .report-trigger, .chesscom-profile')];
        return controls.filter(el => {
          if (!el.offsetWidth) return false;
          // The last observation is a 9px dot centered on the plot's right edge.
          const allowance = el.matches('.rating-plot') ? 5 : 1;
          return el.scrollWidth > el.clientWidth + allowance ||
            (el.offsetHeight < 44 || el.offsetWidth < 44) && el.matches('button,a,select');
        }).map(el => el.className || el.tagName);
      });
      expect(clipped, `${width}px @ ${size}px`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
});

test('section switches stay quiet in the console and phone section names stay on one line', async ({ page, context }) => {
  const noise = [];
  page.on('console', message => { if (['warning', 'error'].includes(message.type()) && /ECharts/.test(message.text())) noise.push(message.text()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await load(page, context);
  // Every destination, including the longest name shown in place of “More”.
  for (const name of ['Performance', 'Chessboard', 'Activity', 'Patterns', 'Rivals', 'Records', 'Openings', 'Overview']) {
    await chooseSection(page, name);
    const nav = page.getByRole('navigation', { name: 'Analysis sections' });
    const broken = await nav.evaluate(node => [...node.querySelectorAll(':scope > .nav-primary a, :scope > .nav-more > .report-trigger')]
      .filter(item => item.offsetWidth && (item.getClientRects().length > 1 || item.scrollWidth > item.clientWidth + 1 || item.getBoundingClientRect().right > innerWidth))
      .map(item => item.textContent));
    expect(broken, name).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(390);
  }
  expect(noise).toEqual([]);
});

test('wrapped facts never start with a separator; an invalid replacement and an empty format explain themselves', async ({ page, context }) => {
  // Two Daily games a week after every other game, whatever the local time zone.
  const later = index => ({ ...game(index, { format: 'daily', rating: 1890 + index, rated: index > 15 }), end_time: Date.UTC(2026, 6, 20, 12) / 1000 + index });
  await load(page, context, [...sample, later(15), later(16)]);
  for (const [width, height] of [[320, 568], [390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    // A separator lives in the item’s own left padding, which is clipped at the start of every row.
    const leading = await page.evaluate(() => [...document.querySelectorAll('.player-meta, .format-sample')].flatMap(row => {
      const clip = row.getBoundingClientRect().left + parseFloat(getComputedStyle(row).getPropertyValue('--separator') || 0);
      const items = [...row.querySelectorAll(':scope > span')].filter(item => item.offsetWidth);
      return items.filter((item, index) => {
        const dot = getComputedStyle(item, '::before');
        if (dot.display === 'none' || dot.content === 'none') return false;
        const starts = !index || item.getBoundingClientRect().top >= items[index - 1].getBoundingClientRect().bottom - 1;
        return starts && (getComputedStyle(row).clipPath === 'none' || item.getBoundingClientRect().left + parseFloat(dot.width) > clip + 1);
      }).map(item => item.textContent);
    }));
    expect(leading, `${width}px`).toEqual([]);
  }
  await page.getByRole('button', { name: 'Change player' }).click();
  const dialog = page.getByRole('dialog', { name: 'Change player' });
  await dialog.getByRole('textbox', { name: 'Chess.com username' }).fill('x');
  await dialog.getByRole('button', { name: 'Load player' }).click();
  await expect(dialog.getByRole('alert')).toContainText('2–30 letters');
  await expect(dialog.getByRole('textbox', { name: 'Chess.com username' })).toHaveAttribute('aria-invalid', 'true');
  await dialog.getByRole('textbox', { name: 'Chess.com username' }).fill('xy');
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.player-identity h1')).toContainText('Example');

  await formatButton(page).click();
  for (const name of ['Rapid', 'Blitz', 'Bullet']) await page.getByRole('group', { name: 'Report formats' }).getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(metrics(page).first()).toHaveText('2');
  await dateButton(page).click();
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await page.getByLabel('From', { exact: true }).fill('2026-07-10');
  await page.getByLabel('To', { exact: true }).fill('2026-07-14');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('.range-empty')).toContainText('No Daily games in this range. Try another format or a wider date range.');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(metrics(page).first()).toHaveText('17');
});
