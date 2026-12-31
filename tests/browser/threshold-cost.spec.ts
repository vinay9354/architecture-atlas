import {expect, test} from '@playwright/test';

test('changing the action changes the cheapest warning threshold', async ({page}) => {
  await page.goto('learn/ai-and-machine-learning/precision-and-recall/');
  await page.locator('[class*=place]').scrollIntoViewIfNeeded();
  const figure = page.getByRole('figure', {name: 'The price of a parcel warning'});
  await expect(figure.getByRole('status')).toContainText(
    '120 warnings. 30 misses × €10 + 50 false alarms × €1 = €350.',
  );
  await expect(figure.getByText('0.3: €260 (lowest cost)', {exact: true})).toBeVisible();
  await figure.getByLabel('What a warning triggers').selectOption('5');
  await expect(figure.getByText('0.5: €550 (lowest cost) (selected)', {exact: true})).toBeVisible();
  await figure.getByRole('slider').press('End');
  await expect(figure.getByRole('status')).toContainText('50 warnings. 60 misses × €10 + 10 false alarms × €5 = €650.');
});
