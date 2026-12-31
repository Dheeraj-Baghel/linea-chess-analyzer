import { test, expect } from './fixtures.js';
import { lichessRecord } from '../fixtures/lichess-games.js';
import { shortPgn } from './helpers.js';

async function linkBox(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Review my game', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Game link', exact: true }).click();
  await expect(dialog.getByRole('textbox')).toHaveCount(1);
  return dialog.getByLabel('Game link', { exact: true });
}

async function paste(box, value) {
  await box.evaluate((input, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, value);
}

test('pasting a Lichess link opens the board directly on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://lichess.org/game/export/Abcd1234?*', route => route.fulfill({ json: lichessRecord() }));
  await paste(await linkBox(page), ' https://lichess.org/Abcd1234/black#3 ');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.workspace-topbar')).toContainText('LICHESS');
});

test('pasting a Chess.com link resolves the exact game without a picker', async ({ page }) => {
  const url = 'https://www.chess.com/game/live/123456';
  const archive = 'https://api.chess.com/pub/player/alice/games/2026/10';
  await page.route('**/api/chesscom/resolve?**', route => route.fulfill({ json: { usernames: ['alice'], month: '2026-10' } }));
  await page.route('https://api.chess.com/pub/player/alice/games/**', route => route.fulfill({ json: route.request().url().endsWith('/archives') ? { archives: [archive] } : { games: [{ url, rules: 'chess', pgn: shortPgn, white: { username: 'Alice' }, black: { username: 'Bob' }, time_class: 'rapid' }] } }));
  await paste(await linkBox(page), url + '?move=3');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.workspace-topbar')).toContainText('CHESS.COM');
});

test('bad links stay editable and Enter retries the corrected link', async ({ page }) => {
  const box = await linkBox(page);
  await paste(box, 'https://lichess.org.example/Abcd1234');
  await expect(page.locator('#link-status')).toContainText('Paste a full');
  await page.route('https://lichess.org/game/export/Abcd1234?*', route => route.fulfill({ json: lichessRecord() }));
  await box.fill('https://lichess.org/Abcd1234');
  await box.press('Enter');
  await expect(page.locator('.workspace-topbar')).toBeVisible();
});
