/**
 * Draws ```mermaid blocks to SVG while the site is built, so readers download no diagram library.
 * Colors come from CSS variables, so one drawing serves the light and the dark theme.
 */
import {createHash} from 'node:crypto';
import mermaid from 'mermaid';

interface Node {
  type: string;
  lang?: string | null;
  value?: string;
  children?: Node[];
  position?: {start: {line: number}};
}

export default function remarkMermaid() {
  return async (tree: Node, file: {path?: string}): Promise<void> => {
    const jobs: Promise<void>[] = [];
    const visit = (parent: Node): void => {
      parent.children?.forEach((node, index) => {
        if (node.type === 'code' && node.lang === 'mermaid') {
          jobs.push(
            draw(node, file.path ?? '').then((element) => {
              parent.children![index] = element;
            }),
          );
        } else visit(node);
      });
    };
    visit(tree);
    await Promise.all(jobs);
  };
}

async function draw(node: Node, path: string): Promise<Node> {
  const source = node.value ?? '';
  const where = `${path}:${node.position?.start.line ?? '?'}`;
  for (const field of ['accTitle', 'accDescr']) {
    if (!new RegExp(`^\\s*${field}\\s*[:{]`, 'm').test(source)) {
      throw new Error(`${where}: this diagram needs ${field}, so that screen readers can describe it.`);
    }
  }
  const id = `diagram-${createHash('sha256').update(where).digest('hex').slice(0, 8)}`;
  try {
    const {svg} = await mermaid.render(id, source);
    return {
      type: 'mdxJsxFlowElement',
      name: 'Diagram',
      attributes: [{type: 'mdxJsxAttribute', name: 'svg', value: svg}],
      children: [],
    } as Node;
  } catch (error) {
    throw new Error(`${where}: Mermaid could not draw this diagram. ${(error as Error).message}`);
  }
}
