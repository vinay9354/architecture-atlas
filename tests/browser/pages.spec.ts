import AxeBuilder from '@axe-core/playwright';
import {readdirSync} from 'node:fs';
import {expect, test} from '@playwright/test';

const build = new URL('../../build/', `file://${__filename}`).pathname;
const pages = readdirSync(build, {recursive: true, encoding: 'utf8'})
  .filter((name) => name.endsWith('index.html') && !name.startsWith('pagefind'))
  .map((name) => name.replace(/index\.html$/, ''));

for (const path of pages) {
  for (const [width, colorScheme] of [
    [320, 'light'],
    [320, 'dark'],
    [1280, 'light'],
    [1280, 'dark'],
  ] as const) {
    test(`/${path} at ${width}px in ${colorScheme} mode`, async ({browser, baseURL}) => {
      const context = await browser.newContext({viewport: {width, height: 800}, colorScheme, reducedMotion: 'reduce'});
      const page = await context.newPage();
      const problems: string[] = [];
      page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('request', (request) => {
        if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!))
          problems.push(`Third party: ${request.url()}`);
      });
      await page.goto(baseURL! + path);

      // Scroll through the page so that visuals loaded on view are checked too.
      for (const visual of await page.locator('figure, [class*=place]').all()) await visual.scrollIntoViewIfNeeded();
      if (await page.locator('[class*=place]').count()) {
        await expect(page.getByRole('button', {name: 'Next event'})).toBeVisible();
      }
      for (const details of await page.locator('main details').all()) {
        await details.evaluate((element: HTMLDetailsElement) => (element.open = true));
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow, 'sideways scrolling').toBeLessThanOrEqual(0);

      const {violations} = await new AxeBuilder({page})
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
      expect(problems).toEqual([]);
      await context.close();
    });
  }
}
