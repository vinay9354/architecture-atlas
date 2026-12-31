import {expect, test} from '@playwright/test';

test('only a miss retries with fewer words, without losing the typed question', async ({page}) => {
  await page.goto('');
  await page.getByRole('button', {name: 'Search', exact: true}).click();
  const modal = page.getByRole('dialog');
  const box = modal.getByRole('searchbox').or(modal.getByRole('textbox'));
  const note = modal.getByText(/Showing results for the shorter search/);
  for (const [question, shorter, title] of [
    ['How can I avoid data leakage?', 'data leakage', 'Testing a model honestly'],
    ['How do I stop my LLM hallucinating?', 'LLM hallucinating', 'How a language model works'],
    ['Kubernetes parcelxyz scheduler placement', 'Kubernetes scheduler placement', 'How Kubernetes chooses a node'],
  ] as const) {
    await box.fill(question);
    await expect(note).toHaveText(`No results for “${question}”. Showing results for the shorter search “${shorter}”.`);
    await expect(modal.getByRole('link', {name: title, exact: true}).first()).toBeVisible();
    await expect(box).toHaveValue(question);
  }
  await box.fill('Why is my pod pending?');
  await expect(modal.getByRole('link', {name: 'How Kubernetes chooses a node', exact: true}).first()).toBeVisible();
  await expect(note).toHaveCount(0);
  await box.fill('ვულკანი მთვარე');
  await expect(modal.locator('pagefind-summary')).toContainText('ვულკანი მთვარე');
  await expect(modal.locator('a.pf-result-link')).toHaveCount(0);
  await expect(note).toHaveCount(0);
  await box.fill('');
  await expect(note).toHaveCount(0);
});

test('the logo returns at 22rem without covering the wordmark or Search', async ({page}) => {
  await page.goto('');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const logo = page.locator('.navbar__inner .navbar__logo');
  for (const width of [320, 351, 352, 360, 375]) {
    await page.setViewportSize({width, height: 690});
    if (width < 352) await expect(logo).toBeHidden();
    else await expect(logo).toBeVisible();
    const right = await page.locator('.navbar__inner .navbar__title').evaluate((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      return r.getBoundingClientRect().right;
    });
    expect(right).toBeLessThanOrEqual(
      await page.getByRole('button', {name: 'Search', exact: true}).evaluate((el) => el.getBoundingClientRect().left),
    );
  }
});
