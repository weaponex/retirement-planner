// Saves the landing page's chart screenshots (UX5) from the sample plan: the
// balances, income by source and estate charts, at 1280 px and 393 px, light
// and dark (UX26). Rerun
// with `npm run landing:shots` when one of those charts changes.
import { test, type Page } from '@playwright/test';

const OUT = 'src/ui/landing/shots';
const CHARTS = [
  { file: 'balances', tab: 'Balances' },
  { file: 'income', tab: 'Income by source' },
  { file: 'estate', tab: 'Estate' },
] as const;
const WIDTHS = [
  { name: 'desktop', width: 1280, height: 900 },
  { name: 'phone', width: 393, height: 852 },
] as const;
const LOOKS = [
  { theme: 'light', suffix: '' },
  { theme: 'dark', suffix: '-dark' },
] as const;

async function openSample(page: Page) {
  await page.goto('./');
  await page.evaluate(() => localStorage.setItem('rp.disclaimer.seen', '1'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Sample', exact: true }).first().click();
  await page
    .getByRole('navigation', { name: 'Plan' })
    .getByRole('button', { name: /^Results/ })
    .click();
  await page.getByText('Up to date').first().waitFor();
}

for (const w of WIDTHS.flatMap((size) => LOOKS.map((look) => ({ ...size, ...look })))) {
  test(`landing shots, ${w.name}, ${w.theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: w.theme });
    await page.setViewportSize({ width: w.width, height: w.height });
    await openSample(page);
    const card = page.getByRole('region', { name: 'Charts' });
    for (const c of CHARTS) {
      await card.getByRole('tab', { name: c.tab, exact: true }).click();
      await card.scrollIntoViewIfNeeded();
      // Let the chart finish drawing.
      await page.waitForTimeout(600);
      // The chart alone: the largest drawing in the tab, without its notes and slider.
      const panel = card.getByRole('tabpanel');
      const index = await panel.evaluate((el) => {
        const svgs = [...el.querySelectorAll('svg')];
        const area = (e: Element) =>
          e.getBoundingClientRect().width * e.getBoundingClientRect().height;
        return svgs.indexOf(svgs.reduce((a, b) => (area(b) > area(a) ? b : a)));
      });
      await panel
        .locator('svg')
        .nth(index)
        .screenshot({
          path: `${OUT}/${c.file}-${w.name}${w.suffix}.png`,
          animations: 'disabled',
        });
    }
  });
}
