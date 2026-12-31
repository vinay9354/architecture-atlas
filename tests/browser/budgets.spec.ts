import {gzipSync} from 'node:zlib';
import {expect, test} from '@playwright/test';

/** The most a page may send, in KB after gzip, which is how GitHub Pages sends it. `visual` is counted apart. */
const BUDGET: Record<string, number> = {document: 45, script: 280, stylesheet: 25, font: 120, visual: 120};

for (const path of [
  '',
  'learn/distributed-systems/consensus-with-raft/',
  'learn/ai-and-machine-learning/precision-and-recall/',
  // The page with the most diagrams, and the visual with the most data.
  'case-studies/zero-trust-application-architecture/',
  'visuals/rag-pipeline-explorer/',
]) {
  test(`/${path} stays within its size budget`, async ({page}) => {
    const sent: Record<string, number> = {};
    const reading: Promise<void>[] = [];
    page.on('response', (response) => {
      const kind = response.url().includes('/viz-') ? 'visual' : response.request().resourceType();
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
    };

    await page.goto(path);
    await settle();
    if (path.startsWith('learn/')) expect(sent.visual, 'a visual far down loads later').toBeUndefined();
    for (const visual of await page.locator('[class*=place]').all()) {
      await visual.scrollIntoViewIfNeeded();
      await expect(page.locator('[class*=waiting]')).toHaveCount(0);
      await settle();
      expect(sent.visual).toBeGreaterThan(0);
    }
    console.log(
      path || 'home',
      Object.entries(BUDGET)
        .map(([kind, limit]) => `${kind} ${(sent[kind] ?? 0).toFixed(0)} of ${limit} KB`)
        .join(', '),
    );
    for (const [kind, limit] of Object.entries(BUDGET)) {
      expect(sent[kind] ?? 0, `${kind} in KB`).toBeLessThanOrEqual(limit);
    }
  });
}
