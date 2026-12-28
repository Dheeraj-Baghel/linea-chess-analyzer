import { test, expect } from '../browser/fixtures.js';
import { readFile } from 'node:fs/promises';
import { chooseSection, dateButton } from './insights-helpers.js';

const root = 'https://api.chess.com/pub/player/testplayer';
const archives = ['09', '10'].map(month => root + '/games/2026/' + month);
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function lookup(page, context, status) {
  const fixture = { status, hits: [0, 0] };
  await context.route('https://api.chess.com/pub/player/**', route => {
    const url = route.request().url();
    const respond = (json, status = 200) => route.fulfill({ json, status, headers: { 'access-control-allow-origin': '*' } });
    if (url === root) return respond({});
    if (!url.startsWith(root + '/')) return respond({}, 404);
    if (url.endsWith('archives')) return respond({ archives });
    const i = archives.indexOf(url);
    if (i < 0) return respond({});
    fixture.hits[i]++;
    const game = {
      url: 'https://www.chess.com/game/live/' + (91200 + i),
      end_time: Date.UTC(2026, 8 + i, 10, 12) / 1000, time_class: 'rapid', time_control: '600', rules: 'chess',
      white: { username: 'TestPlayer', rating: 1300, result: 'win' },
      black: { username: 'Guest', rating: 1300, result: 'resigned' },
      pgn: '[Result "1-0"]\n\n1. e4 e5 2. Nf3 1-0',
    };
    return respond({ games: fixture.empty ? [] : [game] }, fixture.status[i]);
  });
  await page.goto('/insights');
  await page.getByLabel('Chess.com username').fill('TestPlayer');
  await button(page, 'Analyze my chess life').click();
  return fixture;
}

for (const width of [390, 1440]) test.describe('Data recovery ' + width, () => {
  test.use({ viewport: { width, height: 844 }, reducedMotion: 'reduce', hasTouch: width === 390 });

  test('partial coverage, targeted retry, failed replacement and explicit resume', async ({ page, context }) => {
    const source = await lookup(page, context, [503, 200]);
    await expect(page.getByText(/^Partial report/)).toContainText('1 of 2');
    await page.getByText('Archive details').click();
    await expect(page.getByText(/2026-09 ·/).first()).toBeVisible();
    source.status[0] = 200;
    await button(page, 'Retry missing months').click();
    await expect(page.getByText(/^Partial report/)).toHaveCount(0);
    await button(page, 'About this report').click();
    await expect(page.getByText(/^Archive coverage/)).toContainText('2 of 2');
    await page.keyboard.press('Escape');
    expect(source.hits).toEqual([4, 1]); // initial try, two automatic retries, then targeted recovery
    await expect(page.locator('.life-kpis strong').first()).toHaveText('2');
    await dateButton(page).click();
    await button(page, 'Custom').click();
    await page.getByLabel('From', { exact: true }).fill('2026-10-01');
    await button(page, 'Done').click();
    await expect(page.locator('.life-kpis strong').first()).toHaveText('1');
    // An unusable name is explained inside the dialog; the report behind it is untouched.
    await button(page, 'Change player').click();
    await page.getByLabel('Chess.com username').fill('invalid!');
    await button(page, 'Load player').click();
    await expect(page.getByRole('dialog', { name: 'Change player' }).getByRole('alert')).toContainText('2–30 letters');
    await page.keyboard.press('Escape');
    await expect(page.locator('.player-identity h1')).toContainText('TestPlayer');
    await expect(page.locator('.life-kpis strong').first()).toHaveText('1');
    // A well-formed name that has no account fails after the request.
    await button(page, 'Change player').click();
    await page.getByLabel('Chess.com username').fill('AbsentPlayer');
    await button(page, 'Load player').click();
    await expect(page.getByText(/Still showing TestPlayer/)).toBeVisible();
    await expect(page.locator('.life-kpis strong').first()).toHaveText('1');
    await page.reload();
    await expect(page.getByLabel('Chess.com username')).toHaveValue('');
    await button(page, 'Resume last report in this tab').click();
    await dateButton(page).click();
    await expect(page.getByLabel('From', { exact: true })).toHaveValue('2026-10-01');
    await expect(page.locator('.life-kpis strong').first()).toHaveText('1');
    expect(source.hits).toEqual([4, 1]);
  });

  test('cancelling a replacement keeps the previous player and ignores late replies', async ({ page, context }) => {
    await lookup(page, context, [200, 200]);
    await button(page, 'About this report').click();
    await expect(page.getByText(/^Archive coverage/)).toBeVisible();
    await page.keyboard.press('Escape');
    const hold = Promise.withResolvers();
    await context.route('https://api.chess.com/pub/player/slowplayer/**', async route => {
      await hold.promise;
      await route.fulfill({ json: { archives: [] }, headers: { 'access-control-allow-origin': '*' } });
    });
    try {
      await button(page, 'Change player').click();
      await page.getByLabel('Chess.com username').fill('SlowPlayer');
      await button(page, 'Load player').click();
      await button(page, 'Cancel').click();
    } finally { hold.resolve(); }
    await expect(page.getByText(/Import cancelled/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'TestPlayer’s chess life' })).toBeVisible();
    await expect(page.locator('.life-kpis strong').first()).toHaveText('2');
  });

  test('unavailable months are distinct from an empty account', async ({ page, context }) => {
    const source = await lookup(page, context, [503, 503]);
    await expect(page.getByText(/Archive download failed/)).toBeVisible();
    await expect(page.getByText(/No eligible/)).toHaveCount(0);
    source.empty = true;
    source.status = [200, 200];
    await button(page, 'Retry import').click();
    await expect(page.getByText(/No eligible public games/)).toBeVisible();
  });

  test('rate limiting stops the queue and disables requests', async ({ page, context }) => {
    const source = await lookup(page, context, [200, 429]);
    await expect(page.getByText(/Chess.com paused requests/)).toBeVisible();
    await expect(button(page, 'Analyze my chess life')).toBeDisabled();
    expect(source.hits).toEqual([0, 1]);
  });

  test('year export contains September and October after horizontal scroll', async ({ page, context }) => {
    await lookup(page, context, [200, 200]);
    await expect(button(page, 'About this report')).toBeVisible();
    await chooseSection(page, 'Activity');
    const box = page.locator('.life-scroll');
    await box.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    const download = page.waitForEvent('download');
    await button(page, 'Save Activity calendar as image').click();
    const png = await readFile(await (await download).path());
    const info = await page.evaluate(async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const c = document.createElement('canvas');
      c.width = image.width;
      c.height = image.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(image, 0, 0);
      const marked = [];
      for (const x of [1300, 1440]) {
        const pixels = ctx.getImageData(x, 180, 140, 280).data;
        marked.push(pixels.some((v, i) => i % 4 === 0 && v === 146 && pixels[i+1] === 54 && pixels[i+2] === 20));
      }
      return [image.width, image.height, ...marked];
    }, 'data:image/png;base64,' + png.toString('base64'));
    expect(info).toEqual([1920, 600, true, true]);
  });

  test('missing review never exposes the sample or Retry saving', async ({ page }) => {
    await page.goto('/review/unknown');
    await expect(page.getByRole('dialog')).toContainText('Recent local games');
    await expect(page.getByRole('dialog')).toContainText('This game is no longer saved in this browser.');
    await expect(page.locator('.chessboard')).toHaveCount(0);
    await expect(button(page, 'Retry saving')).toHaveCount(0);
    await page.keyboard.press('Escape'); await expect(page.locator('.chessboard')).toHaveCount(0);
    await page.locator('.hero-actions').getByRole('button', { name: 'Review my game' }).click();
    await expect(page.getByRole('dialog')).toContainText('Bring your games');
  });

  test('independent library, practice and archive deletion', async ({ page, context }) => {
    await lookup(page, context, [200, 200]);
    await button(page, 'About this report').click();
    await expect(page.getByText(/^Archive coverage/)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      localStorage.setItem('linea-practice-v1', JSON.stringify({ version: 1, items: {} }));
      localStorage.setItem('linea.appearance', 'dark');
    });
    await page.goto('/library');
    const contents = () => page.evaluate(async () => {
      const db = await new Promise(resolve => {
        const open = indexedDB.open('linea-career');
        open.onsuccess = () => resolve(open.result);
      });
      const keys = await new Promise(resolve => {
        const all = db.transaction('months').objectStore('months').getAllKeys();
        all.onsuccess = () => resolve(all.result);
      });
      db.close();
      return [keys.filter(key => typeof key === 'string' && key.startsWith('v4/')).length,
        keys.filter(key => typeof key === 'string' && key.startsWith('complete/v1/')).length,
        Boolean(localStorage.getItem('linea-practice-v1')), localStorage.getItem('linea.appearance')];
    });
    const clear = async name => {
      await button(page, name).click();
      await button(page, 'Delete local data').click();
      await expect(button(page, 'Delete local data')).toHaveCount(0);
    };
    await clear('Clear game library');
    expect(await contents()).toEqual([2, 1, true, 'dark']);
    await clear('Clear saved practice');
    expect(await contents()).toEqual([2, 1, false, 'dark']);
    await clear('Clear cached Insights');
    expect(await contents()).toEqual([0, 0, false, 'dark']);
    await page.goto('/insights');
    await expect(page.getByLabel('Chess.com username')).toBeVisible();
    await expect(button(page, 'Resume last report in this tab')).toHaveCount(0);
  });
});
