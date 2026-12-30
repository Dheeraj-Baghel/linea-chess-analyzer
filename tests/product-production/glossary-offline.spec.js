import { test,expect } from '@playwright/test';

test('Chess words: an unvisited entry, diagrams and search work after going offline',async ({page,context})=>{
  await page.route('https://fonts.googleapis.com/**',route=>route.fulfill({contentType:'text/css',body:''}));
  await page.goto('/learn/words');await expect(page.getByRole('searchbox')).toBeVisible();
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  try {
    await page.goto('/learn/words/pin');await expect(page.getByRole('heading',{name:'Pin',exact:true})).toBeVisible();
    await expect(page.locator('.word-board svg image')).toHaveCount(4);
    expect(await page.evaluate(async()=>{
      const srcs=[...document.querySelectorAll('.word-board image')].map(x=>x.getAttribute('href'));
      return (await Promise.all(srcs.map(src=>fetch(src).then(r=>r.ok)))).every(Boolean);
    })).toBe(true);
    await page.getByRole('link',{name:'All chess words'}).click();await page.getByRole('searchbox').fill('zwischenzug');
    await expect(page.getByRole('link',{name:'In-between move',exact:true})).toBeVisible();
  } finally {await context.setOffline(false);}
});
