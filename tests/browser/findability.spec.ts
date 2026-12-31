import {expect, test} from '@playwright/test';

test('a phone reader can see the site name, search and beginner route on the first screen', async ({page}) => {
  await page.setViewportSize({width: 320, height: 690});
  await page.goto('');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const title = page.locator('.navbar__inner .navbar__title');
  const search = page.getByRole('button', {name: 'Search', exact: true});
  const start = page.getByRole('link', {name: 'Start the beginner path'});
  await expect(search).toBeInViewport({ratio: 1});
  await expect(start).toBeInViewport({ratio: 1});
  await expect(title).toHaveText('Architecture Atlas');
  const textRight = await title.evaluate((el) => {
    const text = document.createRange();
    text.selectNodeContents(el);
    return text.getBoundingClientRect().right;
  });
  expect(textRight).toBeLessThanOrEqual(await search.evaluate((el) => el.getBoundingClientRect().left));
  expect(await title.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await start.click();
  await expect(page).toHaveURL(/\/paths\/#beginner-to-solutions-architect$/);
  await expect(page.getByRole('heading', {name: 'Beginner to solutions architect'})).toBeInViewport();
});

test('reader questions surface their teaching page in the built search dialog', async ({page}) => {
  await page.goto('');
  await page.getByRole('button', {name: 'Search', exact: true}).click();
  const dialog = page.getByRole('dialog');
  const input = dialog.getByRole('searchbox').or(dialog.getByRole('textbox'));
  // Count distinct page results, not the section links shown beneath each result.
  const results = dialog.locator('a.pf-result-link');
  const questions = [
    ['Why is my pod pending?', 'learn/cloud-and-platforms/kubernetes-scheduling/', 3],
    ['Why is my p99 slow?', 'learn/reliability-and-operations/tail-latency/', 3],
    ['How do I spot data leakage?', 'learn/ai-and-machine-learning/testing-a-model/', 3],
    ['How do I design autocomplete?', 'learn/enterprise-and-industry/search-architecture/', 3],
    ['When is a retry safe?', 'learn/distributed-systems/timeouts-retries-and-backpressure/', 3],
    ['How do I stop a queue growing?', 'learn/system-design/queues-and-logs/', 1],
    ['How do I handle a hot key?', 'learn/system-design/cache-tiers-and-hot-keys/', 1],
    ['What is a latency budget?', 'visuals/latency-budget-calculator/', 1],
    ['How does DNS work?', 'learn/networking-and-security/how-dns-works/', 1],
    ['How do I choose a model threshold?', 'learn/ai-and-machine-learning/precision-and-recall/', 1],
    ['How do I find the owner of data?', 'learn/data/data-modeling-and-governance/', 1],
    ['Where should a beginner start?', 'paths/', 1],
  ] as const;
  for (const [question, path, limit] of questions) {
    await test.step(question, async () => {
      await input.fill(question);
      await expect
        .poll(() => results.evaluateAll((links, n) => links.slice(0, n).map((a) => a.getAttribute('href')), limit))
        .toContain(`/architecture-atlas/${path}`);
    });
  }
});
