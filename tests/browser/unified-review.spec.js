import { test, expect } from './fixtures.js';
import { importText, matePgn, reviewed, shortDeepCheck } from './helpers.js';

test('phone keeps the board, summary, move strip and coach in one workspace', async ({ page }) => {
  await shortDeepCheck(page);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/sample');
  await importText(page, matePgn);
  await reviewed(page);
  await expect(page.locator('.mobile-tabs')).toHaveCount(0);
  await expect(page.locator('.ov-metrics')).toBeVisible();
  await expect(page.locator('.ov-overview-chart')).toBeVisible();
  await page.locator('.start-review').click();
  await expect(page.locator('.chessboard')).toBeVisible();
  await expect(page.locator('.move-entry.current')).toContainText('f3');
  const board = await page.locator('.chessboard').boundingBox();
  const coach = await page.locator('.phone-coach').boundingBox();
  await expect(page.locator('.mode-guided .gr-back')).toHaveCount(0);
  await expect(page.locator('.review-move-arrows button')).toHaveCount(5);
  const controls = await page.locator('.review-move-arrows').boundingBox();
  expect(coach.y + coach.height).toBeLessThanOrEqual(board.y);
  expect(controls.y).toBeGreaterThanOrEqual(board.y + board.height);
  expect(controls.y + controls.height).toBeLessThanOrEqual(844);
  await page.getByRole('button',{name:'Review: next move'}).click();
  await expect(page.locator('.move-entry.current')).toContainText('e5');
  await page.locator('.move-entry').nth(2).click();
  await expect(page.locator('.coach-stage h3')).toContainText('blunder');
  await page.getByRole('button',{name:'Show solution'}).click();
  await page.getByRole('button',{name:'Explain',exact:true}).click();
  await page.getByRole('button',{name:'Play reviewed line'}).click();
  await expect(page.getByRole('region',{name:'Engine line'})).toBeVisible();
  await page.getByRole('button',{name:'Back to review'}).click();
  await expect(page.locator('.move-entry.current')).toContainText('g4');
  await page.getByRole('button',{name:'Review: previous move'}).click();
  await expect(page.locator('.move-entry.current')).toContainText('e5');
  await page.getByRole('button',{name:'Back to Overview'}).click();
  await expect(page.locator('.ov-metrics')).toBeVisible();
});

test('tablet and landscape keep overview and guided review beside the board', async ({ page }) => {
  await page.goto('/sample');
  await expect(page.locator('.start-review')).toBeVisible();
  for (const guided of [false, true]) {
    if (guided) await page.locator('.start-review').click();
    for (const [width, height] of [[600,960],[720,640],[768,1024],[820,1180],[912,684],[844,390],[667,375],[1024,768]]) {
      await page.setViewportSize({width,height});
      await expect(page.locator('.phone-review, .move-strip')).toHaveCount(0);
      const board = await page.locator('.chessboard').boundingBox();
      const panel = await page.locator('.review-panel').boundingBox();
      expect(panel.x).toBeGreaterThanOrEqual(board.x + board.width);
      expect(panel.y).toBeLessThan(board.y + board.height);
      expect(panel.x + panel.width).toBeLessThanOrEqual(width + 1);
    }
  }
});

test('automatic analysis shows progress without a header button', async ({ page }) => {
  await page.setViewportSize({ width: 913, height: 703 });
  await page.goto('/sample');
  const header = page.locator('.review-panel-heading');
  await expect(header.locator('button')).toHaveCount(0);
  await expect(header.locator('progress')).toHaveAttribute('aria-label', 'Instant Check');
  await expect(header.locator('progress')).not.toHaveAttribute('value', '0');
  await importText(page, '[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 2. Nf3 f6 3. Nxe5 fxe5 4. Qh5+ Ke7 5. Qxe5+ Kf7 6. Bc4+ d5 7. Bxd5+ Kg6 *');
  await expect(page.locator('.review-panel')).toHaveAttribute('data-review','complete',{timeout:30000});
  await expect(header.locator('progress')).toHaveAttribute('aria-label','Deep Check');
  await expect(header.locator('button')).toHaveCount(0);
  await reviewed(page);
  await expect(header.locator('progress')).toHaveCount(0);
  await expect(header).not.toContainText('100%');
});
