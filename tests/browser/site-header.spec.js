import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ reducedMotion: 'reduce' });
test('primary links, theme, practice and menu on desktop and mobile', async ({ page }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  const button = name => header.getByRole('button', { name, exact: true });
  const links = header.getByRole('navigation');
  await expect(header.getByText('Review my game')).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Review my game'})).toHaveCount(1);
  await expect(links.locator('a,button')).toHaveText(['Openings','Gambits','Glossary','Practice']);
  for (const [width, height] of [[1440,900],[801,768],[768,1024],[568,320],[320,568],[390,844]]) {
    await page.setViewportSize({width, height});
    const controls = await header.locator('a,button:visible').evaluateAll(items => items.map(item => {
      const r = item.getBoundingClientRect();
      return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && item.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }));
    expect(controls.every(Boolean), String(width)).toBe(true);
  }
  await button('More options').click();
  await page.keyboard.press('Tab');
  await expect(button('Recent local games')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button('More options')).toBeFocused();
  await button('More options').click();
  await button('Display settings').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button('More options')).toBeFocused();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await links.getByText('Openings').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(links.locator('[aria-current]')).toHaveText('Openings');
  await links.getByText('Gambits').click();
  await expect(links.locator('[aria-current]')).toHaveText('Gambits');
  await links.getByText('Glossary').click();
  await expect(links.locator('[aria-current]')).toHaveText('Glossary');
  await expect(page.getByRole('searchbox')).toBeVisible();
  expect((await new AxeBuilder({ page }).include('.site-header').analyze()).violations.map(v=>v.id)).toEqual([]);
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await links.getByText('Practice').click();
  await expect(page.getByRole('dialog')).toContainText('Practice');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.keyboard.press('Escape');
  await button('Practice').click();
  await expect(page.getByRole('dialog')).toContainText('Practice');
});

test('the game header follows review progress and returns to the opening', async ({page}) => {
  const { importText, shortPgn } = await import('./helpers.js');
  await page.goto('/');
  await importText(page, shortPgn);
  const bar = page.getByRole('navigation', {name: 'Game controls'});
  const button = name => bar.getByRole('button', {name, exact: true});
  await expect(bar.locator('.game-opening')).toContainText('Italian Game');
  if (page.viewportSize().width <= 719) {
    await button('More actions').click();
    await expect(bar.getByRole('menuitem', { name:'Export' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('navigation', {name:'Analysis workspace views'}).getByRole('button', {name:'Review', exact:true}).click();
  } else await expect(button('Export')).toBeVisible();
  await expect(button('Practice')).toHaveCount(0);
  await page.getByRole('button', {name:'Start Game Review',exact:true}).click();
  const progress = bar.getByRole('progressbar');
  await expect(progress).toHaveAttribute('value','1');
  await expect(progress).toHaveAttribute('max','8');
  await page.keyboard.press('ArrowRight');
  await expect(progress).toHaveAttribute('value','2');
  await expect(button('Practice')).toBeVisible();
  await expect(button('Export')).toHaveCount(0);
  await button('More actions').click();
  await expect(bar.getByRole('menuitem')).toHaveText(['Export', 'New analysis']);
  await page.keyboard.press('Escape');
  for (const width of [1440, 1024, 720, 390, 320]) {
    await page.setViewportSize({width,height:800});
    await expect(progress).toBeVisible();
    await expect(button('Practice')).toBeVisible();
    expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.setViewportSize({width:1280,height:800});
  await page.getByRole('button',{name:'Back to Overview',exact:true}).click();
  await expect(bar.locator('.game-opening')).toBeVisible();
  await expect(progress).toHaveCount(0);
  await expect(button('Export')).toBeVisible();
});

test('practice survives reload and follows browser history and legacy bookmarks', async ({ page }) => {
  const dialog = page.getByRole('dialog', { name: 'Practice' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  await expect(page).toHaveURL(/\/practice$/);
  await page.goBack();
  await expect(dialog).toBeHidden();
  await page.goForward();
  await expect(dialog).toBeVisible();
  await page.reload();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/');
  await page.goto('/?practice=1&source=test#demo');
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/practice\?source=test#demo$/);
});

test('old and invalid links have a useful destination', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', {name:'Review my game'})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('/learn/unknown');
  await expect(page.getByRole('heading', {name:'Page not found'})).toBeVisible();
  await page.getByRole('link', {name:'Return home'}).click();
  await expect(page).toHaveURL('/');
  // Vite rejects invalid UTF-8 before the client router runs. Exercise history navigation.
  await page.goto('/gambits');
  await page.getByRole('searchbox').waitFor();
  await page.evaluate(() => {
    history.pushState(null, '', '/gambits/%E0%A4');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.getByRole('heading', {name:'Gambit not found'})).toBeVisible();
  await page.getByRole('link', {name:'All gambits'}).click();
  await expect(page).toHaveURL('/gambits');
});

test('Back restores the gambit search and side filter', async ({ page }) => {
  await page.goto('/gambits');
  const search = page.getByRole('searchbox');
  await search.fill('Queen');
  const white = page.getByRole('button', {name:'White', exact:true});
  await white.click();
  await page.locator('.gambit-card.op-row').first().click();
  await expect(page.getByRole('tab', {name:'Practice'})).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue('Queen');
  await expect(white).toHaveAttribute('aria-pressed','true');
});
