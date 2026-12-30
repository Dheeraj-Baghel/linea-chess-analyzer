import { test, expect } from '@playwright/test';

test('browse the book, replay a line and return to the filtered list', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto('/learn/gambits');
  await page.getByRole('link', { name: 'Openings' }).click();
  await expect(page.locator('.learn-result')).toContainText('3,865');
  const search = page.getByRole('searchbox');
  await search.fill('B90');
  await expect(page.locator('.gambit-card').first()).toContainText('Najdorf');
  await search.fill('1. e4 c5');
  await page.locator('.gambit-card').first().click();
  await expect(page.locator('h1')).toContainText('Sicilian Defense');
  await page.getByRole('button', { name: 'First position' }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[aria-current="step"]')).toHaveText('e4');
  await page.getByText('Flip board').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.goBack();
  await expect(search).toHaveValue('1. e4 c5');
  await search.fill('Ruy Lopez');
  await page.locator('.gambit-card').first().click();
  await page.reload();
  await expect(page.locator('h1')).toContainText('Ruy Lopez');
});
