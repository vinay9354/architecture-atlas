import {describe, expect, it} from 'vitest';
import {redirectPage} from '../plugins/redirects';
import remarkMermaid from '../plugins/remark-mermaid';
import remarkHeadingIds, {headingId} from '../plugins/remark-heading-ids';

describe('heading ids match version 1 of the site', () => {
  it.each([
    ['As-Is / To-Be', 'as-is-to-be'],
    ['1. Problem & scope', '1-problem-scope'],
    ['What’s next?', 'whats-next'],
    ['Café — déjà vu', 'cafe-deja-vu'],
  ])('%s', (heading, id) => expect(headingId(heading)).toBe(id));

  it('numbers a repeated heading', () => {
    const heading = () => ({type: 'heading', children: [{type: 'text', value: 'Answer'}], data: undefined as any});
    const tree = {type: 'root', children: [heading(), heading(), heading()]};
    remarkHeadingIds()(tree);
    expect(tree.children.map((h) => h.data.hProperties.id)).toEqual(['answer', 'answer_1', 'answer_2']);
  });
});

describe('redirect pages', () => {
  it('keeps the section that an old link points to', () => {
    const page = redirectPage('/architecture-atlas/learn/data/caching/', 'https://example.org');
    expect(page).toContain('location.replace("/architecture-atlas/learn/data/caching/"+location.search+location.hash)');
    expect(page).toContain('<meta http-equiv="refresh" content="0; url=/architecture-atlas/learn/data/caching/">');
    expect(page).toContain('noindex');
  });
});

describe('diagrams', () => {
  const draw = async (value: string, meta: string | null = 'title="Example"') => {
    const tree = {type: 'root', children: [{type: 'code', lang: 'mermaid', meta, value} as any]};
    await remarkMermaid()(tree, {path: 'example.md'});
    const props = Object.fromEntries(tree.children[0].attributes.map((a: any) => [a.name, a.value]));
    return {svg: props.svg as string, ...(JSON.parse(props.text) as {ordered: boolean; lines: string[]})};
  };

  it('lists the connections of a flowchart', async () => {
    const {svg, ordered, lines} = await draw('flowchart LR\n A[Client] -->|asks| B[API]\n B --> C[(Store)]');
    expect(svg).toMatch(/^<svg/);
    expect(ordered).toBe(false);
    expect(lines).toEqual(['Client → API: asks', 'API → Store']);
  });

  it('keeps the order of messages', async () => {
    const {ordered, lines} = await draw(
      'sequenceDiagram\n participant A as App\n participant D as Database\n A->>D: read\n D-->>A: row',
    );
    expect(ordered).toBe(true);
    expect(lines).toEqual(['App → Database: read', 'Database → App: row']);
  });

  it('refuses a diagram without a title, or one that Mermaid cannot draw', async () => {
    await expect(draw('flowchart LR\n A --> B', null)).rejects.toThrow(/example\.md.*needs a title/);
    await expect(draw('flowchart LR\n A --> [')).rejects.toThrow(/could not draw/);
  });
});
