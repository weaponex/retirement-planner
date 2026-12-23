// Household between a phone's and a computer's width (IF5): no label or box runs into another,
// whether it shows one person or both.
import { expect, test } from '@playwright/test';
import { tab } from './helpers';

test('labels and boxes never overlap, from a small tablet up', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Sample', exact: true }).click();
  await tab(page, 'Household');
  for (const width of [761, 800, 900, 1020, 1021, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('group', { name: 'Whose details' })).toHaveCount(
      width <= 1020 ? 1 : 0,
    );
    const overlaps = await page.locator('.hh').evaluate((card) => {
      const shown = [
        ...card.querySelectorAll('.hh-person:not(.bare) .field-label'),
        ...card.querySelectorAll('.field-control'),
      ];
      const boxes = shown.map((e) => {
        const r = document.createRange();
        r.selectNodeContents(e);
        return { text: e.textContent, r: r.getBoundingClientRect() };
      });
      return boxes.flatMap((a, i) =>
        boxes
          .slice(i + 1)
          .filter(
            (b) =>
              a.r.right > b.r.left + 1 &&
              b.r.right > a.r.left + 1 &&
              a.r.bottom > b.r.top + 1 &&
              b.r.bottom > a.r.top + 1,
          )
          .map((b) => `${a.text} / ${b.text}`),
      );
    });
    expect(overlaps, `at ${width}px`).toEqual([]);
  }
});
