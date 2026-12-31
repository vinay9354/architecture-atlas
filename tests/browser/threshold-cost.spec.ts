import {expect, test} from '@playwright/test';

const lesson = 'learn/ai-and-machine-learning/precision-and-recall/';

test('moving the line reclassifies fixed parcels before the reader chooses a cost comparison', async ({page}) => {
  await page.goto(lesson);
  await page.locator('[class*=place]').scrollIntoViewIfNeeded();
  const figure = page.getByRole('figure', {name: 'The price of a parcel warning'});
  const plot = figure.getByRole('img', {name: /Parcels grouped by score/});
  const comparison = figure.getByRole('list', {name: 'Cost by threshold'});
  const marks = plot.locator('g path, g circle');
  const geometry = () =>
    marks.evaluateAll((nodes) =>
      nodes.map((n) =>
        n.tagName === 'path' ? n.getAttribute('d') : [n.getAttribute('cx'), n.getAttribute('cy')].join(','),
      ),
    );
  await expect(plot.locator('g path')).toHaveCount(10); // ten late parcels per triangle
  await expect(plot.locator('g circle')).toHaveCount(90);
  const fixed = await geometry();
  const line = plot.locator('line').last();
  const x = () => line.evaluate((n) => Number(n.getAttribute('x1')));
  const middle = await x();
  await expect(figure.getByRole('status')).toContainText(
    '120 warnings: 70 caught and 50 false alarms. On the quiet side: 30 missed and 850 correctly left alone.',
  );
  await expect(comparison).toHaveCount(0);
  await expect(page.getByText(/\(lowest cost\)/)).not.toBeVisible();
  const slider = figure.getByRole('slider');
  await slider.press('Home');
  expect(await x()).toBeLessThan(middle);
  expect(await geometry()).toEqual(fixed);
  await expect(figure.getByRole('status')).toContainText(
    '250 warnings: 90 caught and 160 false alarms. On the quiet side: 10 missed',
  );
  await expect(comparison).toHaveCount(0);
  await figure.getByRole('button', {name: 'Choose 0.3 and compare costs'}).press('Enter');
  await expect(comparison.getByText('0.3: €260 (lowest cost) (selected)')).toBeVisible();
  await figure.getByLabel('What a warning triggers').selectOption('5');
  await expect(comparison).toHaveCount(0);
  await slider.press('ArrowRight');
  await figure.getByRole('button', {name: 'Choose 0.5 and compare costs'}).press('Space');
  await expect(comparison.getByText('0.5: €550 (lowest cost) (selected)')).toBeVisible();
  await slider.press('End');
  expect(await x()).toBeGreaterThan(middle);
  expect(await geometry()).toEqual(fixed);
  await expect(figure.getByRole('status')).toContainText(
    '50 warnings: 40 caught and 10 false alarms. On the quiet side: 60 missed',
  );
  await expect(comparison).toHaveCount(0);
});

test.describe('text-only prediction', () => {
  test.use({javaScriptEnabled: false});
  test('the score groups and the six costs work without JavaScript or an early reveal', async ({page}) => {
    await page.goto(lesson);
    const costs = page.getByRole('table').filter({has: page.getByRole('columnheader', {name: 'Automatic message'})});
    await expect(costs).not.toBeVisible();
    await page.getByText('Read what the simulator shows as text', {exact: true}).press('Enter');
    await expect(page.getByText(/Its 20 late parcels now count as misses/)).toBeVisible();
    await expect(costs).not.toBeVisible();
    await page.getByText('I have chosen a threshold: compare costs', {exact: true}).press('Enter');
    await expect(costs).toBeVisible();
    for (const amount of ['260', '350', '610', '900', '550', '650']) await expect(costs).toContainText(amount);
  });
});
