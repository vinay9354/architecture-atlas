import {expect, test} from '@playwright/test';

/** The build already fails when a redirect has no target. These check what the browser does with one. */
for (const [from, to] of [
  ['databases-and-storage/caching-architecture/', 'learn/data/caching/'],
  ['databases-and-storage/caching-architecture/#sources', 'learn/data/caching/#sources'],
  ['start-here/glossary/#testing', 'glossary/testing/'],
  ['start-here/glossary/', 'glossary/'],
] as const) {
  test(`/${from} leads to /${to}`, async ({page, baseURL}) => {
    await page.goto(from);
    await expect(page).toHaveURL(baseURL! + to);
    await expect(page.getByRole('heading', {level: 1})).toBeVisible();
  });
}
