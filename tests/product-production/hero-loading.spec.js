import { test, expect } from '@playwright/test';

test('fresh homepage plays the full entrance before offline setup', async ({ page }) => {
  test.setTimeout(90000);
  const files = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/models/staunton/')) files.push(path);
  });
  await page.addInitScript(() => {
    const register = navigator.serviceWorker.register.bind(navigator.serviceWorker);
    navigator.serviceWorker.register = (...args) => {
      window.boardReadyAtRegistration = Boolean(document.querySelector('.hero-scene[data-entrance="complete"]'));
      return register(...args);
    };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let release;
  const geometry = new Promise(resolve => { release = resolve; });
  await page.route('**/pieces-v1.glb', async route => { await geometry; await route.continue(); });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.hero-stage')).toBeVisible();
    await expect(page.locator('.hero-poster')).toHaveCount(0);
    expect(await page.evaluate(() => window.boardReadyAtRegistration)).toBeUndefined();
  } finally { release(); }
  await expect(page.locator('.hero-scene')).toHaveAttribute('data-ready', 'true', { timeout: 45000 });
  await expect(page.locator('.hero-scene')).toHaveAttribute('data-entrance', 'complete', { timeout: 30000 });
  await expect.poll(() => page.evaluate(() => window.boardReadyAtRegistration)).toBe(true);
  const angle = () => page.locator('.hero-scene').getAttribute('data-angle');
  const initial = await angle();
  await expect.poll(angle).not.toBe(initial);
  expect(files.some(path => path.includes('/textures/'))).toBe(false);
});
