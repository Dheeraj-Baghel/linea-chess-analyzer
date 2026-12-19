import { expect } from '../browser/fixtures.js';

export const reportNav = page => page.getByRole('navigation', { name: 'Analysis sections' });
export const formatButton = page => page.getByRole('button', { name: /^Report formats:/ });
export const dateButton = page => page.getByRole('button', { name: /^Date range:/ });

export async function chooseSection(page, name, keyboard = false) {
  const nav = reportNav(page);
  const picker = nav.getByRole('combobox', { name: 'Section' });
  if (await picker.isVisible()) {
    await picker.selectOption(name);
  } else {
    const activate = async node => {
      if (!keyboard) return node.click();
      await node.focus();
      await page.keyboard.press('Enter');
    };
    const link = nav.getByRole('link', { name, exact: true });
    if (!await link.isVisible()) await activate(nav.getByRole('button', { name: /More sections/ }));
    await activate(link);
  }
  await expect(page.locator('#life-' + name)).toBeVisible();
}
