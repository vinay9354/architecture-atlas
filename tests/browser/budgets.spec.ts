import {gzipSync} from 'node:zlib';
import {expect, test} from '@playwright/test';

/** The most a page may send, in KB after gzip, which is how GitHub Pages sends it. */
const BUDGET = {document: 45, script: 270, stylesheet: 25, font: 120};
const VISUAL_BUDGET = 120;

for (const path of ['', 'learn/distributed-systems/consensus-with-raft/']) {
  test(`/${path} stays within its size budget`, async ({page}) => {
    const sent: Record<string, number> = {};
    const reading: Promise<void>[] = [];
    page.on('response', (response) => {
      const kind = response.request().resourceType();
      reading.push(
        response.body().then((body) => {
          const kb = (kind === 'font' ? body.length : gzipSync(body).length) / 1024;
          sent[kind] = (sent[kind] ?? 0) + kb;
        }),
      );
    });
    const settle = async () => {
      await page.waitForLoadState('networkidle');
      await Promise.all(reading);
      return {...sent};
    };

    await page.goto(path);
    const first = await settle();
    for (const [kind, limit] of Object.entries(BUDGET)) {
      const kb = first[kind] ?? 0;
      test.info().annotations.push({type: 'size', description: `${kind} ${kb.toFixed(0)} of ${limit} KB`});
      expect(kb, `${kind} in KB`).toBeLessThanOrEqual(limit);
    }

    if (await page.locator('[class*=place]').count()) {
      await page.locator('[class*=place]').scrollIntoViewIfNeeded();
      await expect(page.getByRole('button', {name: 'Next event'})).toBeVisible();
      const visual = (await settle()).script! - first.script!;
      test.info().annotations.push({type: 'size', description: `visual ${visual.toFixed(0)} of ${VISUAL_BUDGET} KB`});
      expect(visual, 'the simulator loads only when it is near').toBeGreaterThan(0);
      expect(visual, 'visual in KB').toBeLessThanOrEqual(VISUAL_BUDGET);
    }
    console.log(
      path || 'home',
      test
        .info()
        .annotations.map((a) => a.description)
        .join(', '),
    );
  });
}
