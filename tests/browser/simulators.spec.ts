import {expect, test} from '@playwright/test';
import {readdirSync, readFileSync} from 'node:fs';

const docs = new URL('../../docs/', `file://${__filename}`).pathname;
const pages = readdirSync(docs, {recursive: true, encoding: 'utf8'}).filter(
  (name) => name.endsWith('.mdx') && readFileSync(docs + name, 'utf8').includes("OnDemand'"),
);

/** The models have unit tests. This checks that every control of every simulator can be used without an error. */
for (const name of pages) {
  const path = `${name.replace(/\.mdx$/, '')}/`;
  test(`every control works: /${path}`, async ({page}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.goto(path);
    for (const place of await page.locator('[class*=place]').all()) {
      await place.scrollIntoViewIfNeeded();
      const visual = place.locator('figure');
      await expect(visual).toBeVisible();
      const before = await visual.innerText();

      for (const select of await visual.locator('select:enabled').all()) await select.selectOption({index: 1});
      for (const slider of await visual.locator('input[type=range]:enabled').all()) {
        await slider.press('End');
        await slider.press('Home');
        await slider.press('ArrowRight');
      }
      for (const field of await visual.locator('input[type=number]:enabled').all()) {
        await field.fill('');
        await field.fill('3');
      }
      for (const box of await visual.locator('input[type=checkbox]:enabled').all()) await box.click();
      let changed = (await visual.innerText()) !== before;
      const buttons = await visual.getByRole('button').count();
      for (let i = 0; i < buttons; i++) {
        const button = visual.getByRole('button').nth(i);
        if ((await button.count()) && (await button.isEnabled())) await button.click();
        changed ||= (await visual.innerText()) !== before;
      }
      expect(changed).toBe(true);
      expect(await visual.innerText()).not.toMatch(/NaN|Infinity|undefined|\[object/);
      const wide = await visual.evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(wide).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}
