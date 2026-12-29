import {readdirSync, readFileSync} from 'node:fs';
import {expect, it} from 'vitest';

/** One idea has one home. This many words in a row on two pages means that a passage was copied. */
const LENGTH = 25;
const docs = new URL('../docs/', import.meta.url).pathname;

function words(page: string): string[] {
  return (
    readFileSync(docs + page, 'utf8')
      .replace(/^---[\s\S]*?^---/m, '')
      .replace(/^```[\s\S]*?^```/gm, ' ')
      .replace(/^## (Sources|References)$[\s\S]*/m, '')
      // Labs have to say what they cost and touch, exercises how long they take. Those lines may be alike.
      .replace(/^## Cost and account warnings$[\s\S]*?(?=^## )/m, ' ')
      .replace(/^\*\*(Cost|Time):\*\*[\s\S]*?\n\n/gm, ' ')
      .replace(/^(import|\||#).*$/gm, ' ')
      .replace(/\]\([^)]*\)/g, ' ')
      .toLowerCase()
      .match(/[a-z0-9]+/g) as string[]
  );
}

export function repeats(): string[] {
  const seen = new Map<string, string>();
  const found = new Map<string, string>();
  for (const page of readdirSync(docs, {recursive: true, encoding: 'utf8'}).filter((name) => /\.mdx?$/.test(name))) {
    const all = words(page) ?? [];
    for (let i = 0; i + LENGTH <= all.length; i++) {
      const passage = all.slice(i, i + LENGTH).join(' ');
      const other = seen.get(passage);
      if (other === undefined) seen.set(passage, page);
      else if (other !== page) found.set(`${other} and ${page}`, found.get(`${other} and ${page}`) ?? passage);
    }
  }
  return [...found].map(([pages, passage]) => `${pages}: ${passage}`);
}

// Reads every page: give it time on a busy machine.
it('repeats no long passage on two pages', {timeout: 60_000}, () => {
  expect(repeats()).toEqual([]);
});
