import {expect, test, type Page} from '@playwright/test';

/** Follows the "What to try" steps on each page and expects the numbers that the page promises. */
async function open(page: Page, name: string): Promise<void> {
  await page.goto(`visuals/${name}/`);
  await page.locator('[class*=place]').scrollIntoViewIfNeeded();
  await expect(page.locator('[class*=summary]')).toBeVisible();
}
const says = (page: Page, text: string | RegExp) => expect(page.locator('[class*=summary]')).toContainText(text);

test('latency budget calculator', async ({page}) => {
  await open(page, 'latency-budget-calculator');
  await says(page, 'uses 265 ms of the 800 ms');
  await says(page, '615 ms');
  await page.getByLabel('Retries').fill('3');
  await says(page, '1,215 ms, over the target');
  await page.getByLabel('Timeout per attempt').fill('150');
  await expect(page.getByText('healthy calls will time out')).toBeVisible();
  await page.getByRole('button', {name: /fan-out to 8/}).click();
  await says(page, '7.7% of requests');
  await page.getByLabel('Backends called in parallel').fill('64');
  await says(page, '47.4% of requests');
  await page.getByRole('button', {name: /90% utilization/}).click();
  await says(page, 'over by 425 ms');
  await page.getByRole('button', {name: 'Add a stage'}).click();
  await says(page, 'over by 435 ms');
  await page.getByRole('button', {name: 'Remove stage 5'}).click();
  await says(page, 'over by 425 ms');
});

test('cache explorer', async ({page}) => {
  await open(page, 'cache-hit-miss-explorer');
  await says(page, 'Hit ratio 60.2%');
  await page.getByLabel('Capacity').fill('100');
  await says(page, 'Hit ratio 31.5%');
  await page.getByRole('button', {name: /TTL only/}).click();
  await says(page, /Hit ratio 82.2%.*22.9\d?% of reads stale/);
  await page.getByLabel('Delete-on-write invalidation').check();
  await says(page, 'Hit ratio 79.2%');
  await page.getByRole('button', {name: /Small cache/}).click();
  await says(page, 'Hit ratio 47.7%');
  await page.getByLabel('Eviction policy').selectOption('lfu');
  await says(page, 'Hit ratio 55.1%');
});

test('consistency timeline', async ({page}) => {
  await open(page, 'consistency-timeline');
  await says(page, '2 of 4 reads fresh, 2 stale');
  await page.getByRole('button', {name: 'Read-your-writes token'}).click();
  await says(page, '4 of 4 reads fresh');
  await page.getByLabel('Who reads').selectOption('other');
  await says(page, '2 stale');
  await page.getByRole('button', {name: 'Partition after the write'}).click();
  await says(page, '4 stale');
  await page.getByLabel('Read policy').selectOption('leader');
  await says(page, '4 rejected');
  await expect(page.getByLabel('W: nodes that must have the write')).toBeDisabled();
});

test('RAG explorer', async ({page}) => {
  await open(page, 'rag-pipeline-explorer');
  await says(page, 'the best holds 25 of 31 answer words');
  await page.getByRole('button', {name: 'Fixed 40 / overlap 10'}).click();
  await says(page, 'the best holds 21 of 31 answer words');
  await page.getByRole('button', {name: 'Sentence-aware'}).click();
  await says(page, 'reaches the model whole');
  await says(page, '145 used');
  await page.getByLabel('Ask the documents').selectOption('q4');
  await says(page, 'No chunk shares a term');
  await page.getByLabel('Ask the documents').selectOption('custom');
  await page.getByLabel('Your question').fill('warranty battery');
  await says(page, 'Top chunk warranty-terms');
});

test('agent trace viewer', async ({page}) => {
  await open(page, 'agent-trace-viewer');
  await says(page, '4,515 ms wall clock');
  const details = page.getByRole('region', {name: 'Selected step'});
  await page.getByRole('button', {name: 'Next step'}).click();
  await expect(details).toContainText('execute_tool get_order');
  await page.getByRole('button', {name: '2. tool'}).focus();
  await page.keyboard.press('End');
  await expect(details).toContainText('Final answer');
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('button', {name: '9. result'})).toBeFocused();
  await page.getByLabel('Trace', {exact: true}).selectOption('runaway-search');
  await says(page, 'Stopped by budget_exceeded.model_calls');
  await page.getByLabel('Input', {exact: true}).fill('0');
  await says(page, '0.000370 CU');
});
