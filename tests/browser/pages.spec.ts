import AxeBuilder from '@axe-core/playwright';
import {readdirSync} from 'node:fs';
import {expect, test} from '@playwright/test';
import redirects from '../../redirects.json';
import {unreadableDiagramText} from './contrast';

const build = new URL('../../build/', `file://${__filename}`).pathname;
const pages = readdirSync(build, {recursive: true, encoding: 'utf8'})
  .filter((name) => name.endsWith('index.html') && !name.startsWith('pagefind'))
  .map((name) => name.replace(/index\.html$/, ''))
  .filter((path) => !(`/${path}` in redirects));
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

// Recording a trace of every page doubles the time, and the messages already name the element.
test.use({trace: 'off'});

for (const path of pages) {
  test(`/${path}`, async ({browser, baseURL}) => {
    const context = await browser.newContext({
      viewport: {width: 1280, height: 800},
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const problems: string[] = [];
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!))
        problems.push(`Third party: ${request.url()}`);
    });
    const checkRules = async (when: string, builder: AxeBuilder): Promise<void> => {
      const {violations} = await builder.analyze();
      problems.push(...violations.map((v) => `${when}: ${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`));
    };
    await page.goto(baseURL! + path);

    // Load the visuals and open everything that is folded, so that they are checked too.
    for (const visual of await page.locator('[class*=place]').all()) await visual.scrollIntoViewIfNeeded();
    await expect(page.locator('[class*=waiting]')).toHaveCount(0);
    await page
      .locator('main details')
      .evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));

    await checkRules('light', new AxeBuilder({page}).withTags(RULES));
    problems.push(...(await page.evaluate(unreadableDiagramText)).map((text) => `light: ${text}`));

    // On a phone the menu and the layout differ. Colors are the only thing that differs in dark mode.
    await page.setViewportSize({width: 320, height: 800});
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) problems.push(`scrolls sideways by ${overflow}px at 320px`);
    await checkRules('phone', new AxeBuilder({page}).withTags(RULES));

    await page.emulateMedia({colorScheme: 'dark'});
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await checkRules('dark', new AxeBuilder({page}).withRules(['color-contrast', 'link-in-text-block']));
    problems.push(...(await page.evaluate(unreadableDiagramText)).map((text) => `dark: ${text}`));

    expect(problems).toEqual([]);
    await context.close();
  });
}
