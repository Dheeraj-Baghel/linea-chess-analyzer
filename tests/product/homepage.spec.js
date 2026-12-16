import { test, expect } from '../browser/fixtures.js';
import AxeBuilder from '@axe-core/playwright';

const scene = page => page.locator('.hero-scene');
const angle = async page => Number(await scene(page).getAttribute('data-angle'));
const scrollAngle = async page => Number(await scene(page).getAttribute('data-scroll-angle'));
const waitForBoard = async page => {
  await expect(scene(page).locator('canvas')).toBeVisible({ timeout: 30000 });
  await expect(scene(page)).toHaveAttribute('data-ready', 'true', { timeout: 30000 });
};
const fitsViewport = page => page.evaluate(() => ({
  x: document.documentElement.scrollWidth - innerWidth,
  y: document.documentElement.scrollHeight - innerHeight,
}));

test('the board turns clockwise at rest and responds only to wheel input over the hero', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/'); await waitForBoard(page);
  const initial = await angle(page);
  const heading = page.getByRole('heading', { name: /Turn your mistakes/ });
  const box = await heading.boundingBox();
  const navbar = page.getByRole('banner');
  const navbarBox = await navbar.boundingBox();
  await expect.poll(() => angle(page)).toBeLessThan(initial - .015);
  await page.mouse.move(683, 25);
  await page.mouse.wheel(0, 220);
  // Wait for more renders, not a fixed timer: headless WebGL can be slow.
  const afterNavWheel = await angle(page);
  await expect.poll(() => angle(page)).toBeLessThan(afterNavWheel - .015);
  expect(await scrollAngle(page)).toBe(0);
  await page.mouse.move(683, 650);
  await page.mouse.wheel(0, 220);
  await expect.poll(() => scrollAngle(page), { timeout: 15000 }).toBeCloseTo(-.77, 2);
  await page.mouse.wheel(0, -400);
  await expect.poll(() => scrollAngle(page), { timeout: 15000 }).toBeCloseTo(.63, 2);
  const afterScroll = await angle(page);
  await expect.poll(() => angle(page)).toBeLessThan(afterScroll - .015);
  expect(await heading.boundingBox()).toEqual(box);
  expect(await navbar.boundingBox()).toEqual(navbarBox);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('the navbar stays pinned if a short viewport needs to scroll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 320 }); await page.goto('/');
  const navbar = page.getByRole('banner');
  expect((await navbar.boundingBox()).y).toBe(0);
  await page.mouse.move(195, 280);
  await page.mouse.wheel(0, 160);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect((await navbar.boundingBox()).y).toBe(0);
});

test.describe('touch homepage', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('swiping the board up and down turns it without moving the page', async ({ page }) => {
    await page.goto('/'); await waitForBoard(page);
    const session = await page.context().newCDPSession(page);
    const { x, y, width, height } = await scene(page).boundingBox();
    const swipe = async (start, direction) => {
      const point = step => ({ x: x + width / 2, y: start + step * 12 * direction });
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(0)] });
      for (let step = 1; step <= 6; step++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(step)] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipe(y + height * .65, -1);
    await expect.poll(() => scrollAngle(page), { timeout: 15000 }).toBeCloseTo(-.252, 2);
    await swipe(y + height * .65 - 72, 1);
    await expect.poll(() => scrollAngle(page), { timeout: 15000 }).toBeCloseTo(0, 2);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});

test('reduced motion uses a static board, retains import, and passes axe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  await expect(page.getByRole('img', { name: /Static preview of a legal/ })).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  await page.locator('.hero-actions').getByRole('button', { name: 'Review my game' }).click();
  await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape');
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
});

test('WebGL failure retains the static board and usable phone layout', async ({ page }) => {
  await page.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { if (kind === 'webgl2' || kind === 'webgl') return null; return original.call(this, kind, ...args); }; });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/');
  await expect(page.getByRole('img', { name: /Static preview of a legal/ })).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  expect(await fitsViewport(page)).toEqual({ x: 0, y: 0 });
});

test('home renders one screen on desktop, tablet and phone without loading previews or the engine', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests = []; page.on('request', request => requests.push(request.url()));
  for (const [width, height] of [[1366, 768], [768, 1024], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height }); await page.goto('/');
    await expect(page.getByText('FREE DURING BETA', { exact: true })).toBeInViewport();
    const buttons = page.locator('.hero-actions').getByRole('button');
    await expect(buttons).toHaveText([/Review my game/, /Analyze my chess life/]);
    const [review, analyze] = await buttons.evaluateAll(items => items.map(el => {
      const { x, y, width } = el.getBoundingClientRect();
      return { x, y, width, background: getComputedStyle(el).backgroundColor };
    }));
    expect(review.background).toBe(analyze.background);
    expect(review.width).toBeCloseTo(analyze.width, 0);
    expect(review.y).toBe(analyze.y);
    expect((review.x + analyze.x + analyze.width) / 2).toBeCloseTo(width / 2, 0);
    await expect(buttons.first()).toBeInViewport(); await expect(buttons.last()).toBeInViewport();
    await expect(page.locator('.hero-copy button')).toHaveCount(2);
    await expect(page.locator('.hero-actions ~ *')).toHaveCount(0);
    await expect(page.locator('.homepage > section')).toHaveCount(1);
    await expect(page.locator('.home-strip, .home-feature, .home-upcoming, .home-faq, .home-finale, .home-footer')).toHaveCount(0);
    expect(await fitsViewport(page), `${width}×${height}`).toEqual({ x: 0, y: 0 });
  }
  expect(requests.filter(url => /\/previews\/.*\.(webm|mp4)|\/engine\/stockfish|\.wasm(\?|$)/.test(url))).toEqual([]);
});

test('Review my game still offers all import methods and pauses the homepage board', async ({ page }) => {
  await page.goto('/sample'); await expect(page.getByRole('gridcell')).toHaveCount(64);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(entry => entry.name.includes('HeroChessScene')))).toBe(false);
  await page.getByRole('link', { name: 'Linea chess analysis', exact: true }).click(); await waitForBoard(page);
  const review = page.locator('.hero-actions').getByRole('button', { name: 'Review my game', exact: true });
  await review.click();
  const dialog = page.getByRole('dialog');
  const sources = dialog.getByRole('group', { name: 'Import source', exact: true });
  for (const name of ['Chess.com', 'Lichess', 'PGN game']) {
    const choice = sources.getByRole('button', { name, exact: true });
    await choice.click(); await expect(choice).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(scene(page)).toHaveAttribute('data-active', 'false');
  const pausedFrames = await scene(page).getAttribute('data-frames');
  await page.waitForTimeout(500);
  expect(await scene(page).getAttribute('data-frames')).toBe(pausedFrames);
  await page.keyboard.press('Escape'); await expect(review).toBeFocused();
  await expect(scene(page)).toHaveAttribute('data-active', 'true');
});

test('Analyze my chess life still opens the career lookup', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  await page.getByRole('button', { name: 'Analyze my chess life' }).click();
  await expect(page).toHaveURL(/\/insights$/);
});


test('cold start and reload never display the flat board while the scene downloads', async ({ page }) => {
  for (const reload of [false, true]) {
    let resume;
    const gate = new Promise(resolve => { resume = resolve; });
    const sceneModule = /\/src\/HeroChessScene\.jsx(?:\?.*)?$/;
    const hold = async route => { await gate; await route.fallback(); };
    await page.route(sceneModule, hold);
    const requested = page.waitForRequest(sceneModule);
    try {
      if (reload) await page.reload({ waitUntil: 'domcontentloaded' });
      else await page.goto('/', { waitUntil: 'domcontentloaded' });
      await requested;
      await expect(page.getByRole('button', { name: /Analyze my chess life/ })).toBeVisible();
      await expect(page.locator('.hero-static')).toHaveCount(0);
      await expect(page.locator('.hero-rotate-hint')).toHaveCSS('opacity', '0');
    } finally {
      resume();
      await page.unroute(sceneModule, hold);
    }
    await waitForBoard(page);
    await expect(page.locator('.hero-rotate-hint')).toHaveCSS('opacity', '1');
    await expect(page.locator('.hero-static')).toHaveCount(0);
  }
});
