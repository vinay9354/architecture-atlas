import {readdirSync, readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

const docs = new URL('../docs/', import.meta.url).pathname;
const pages = readdirSync(docs, {recursive: true, encoding: 'utf8'}).filter((name) => /\.mdx?$/.test(name));

describe.each(pages)('%s', (page) => {
  const text = readFileSync(docs + page, 'utf8');
  const front = Object.fromEntries(
    text
      .split(/^---$/m)[1]!
      .trim()
      .split('\n')
      .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]),
  );

  it('has complete front matter', () => {
    expect(front.title).toBeTruthy();
    expect(front.description!.length).toBeGreaterThan(50);
    expect(front.description!.length).toBeLessThanOrEqual(160);
    expect(['beginner', 'intermediate', 'advanced']).toContain(front.level);
    expect(Number(front.minutes)).toBeGreaterThan(0);
    expect(front.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('claims a review only with a reviewer’s GitHub name', () => {
    if ('reviewed_by' in front) expect(front.reviewed_by).toMatch(/^[a-z\d](-?[a-z\d]){0,38}$/i);
  });

  it('has a knowledge check and sources', () => {
    expect(text).toContain('<Quiz');
    expect(text).toMatch(/^## Sources$/m);
  });
});
