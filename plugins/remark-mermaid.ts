/**
 * Draws ```mermaid blocks to SVG while the site is built, so readers download no diagram library.
 * Colors come from CSS variables, so one drawing serves the light and the dark theme. Every diagram needs a
 * title, written as ```mermaid title="…" or as `accTitle:` inside the diagram.
 */
import {createHash} from 'node:crypto';
import {relative} from 'node:path';
import mermaid from 'mermaid';
import {describeDiagram} from './describe-diagram';

interface Node {
  type: string;
  lang?: string | null;
  meta?: string | null;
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
  const where = `${relative(process.cwd(), path)}:${node.position?.start.line ?? '?'}`;
  const source = node.value ?? '';
  const title = /title="([^"]+)"/.exec(node.meta ?? '')?.[1] ?? /^\s*accTitle\s*:\s*(.+)$/m.exec(source)?.[1];
  if (!title) throw new Error(`${where}: this diagram needs a title, so that screen readers can name it.`);
  const id = `diagram-${createHash('sha256').update(where).digest('hex').slice(0, 8)}`;
  try {
    const {svg} = await mermaid.render(id, source);
    return {
      type: 'mdxJsxFlowElement',
      name: 'Diagram',
      attributes: Object.entries({
        // The figure around the drawing has the title, so the drawing itself needs no role or name.
        svg: svg.replace(/ role="[^"]*"/, '').replace(/ aria-roledescription="[^"]*"/, ' aria-hidden="true"'),
        title: title.trim(),
        text: JSON.stringify(describeDiagram(svg, source)),
      }).map(([name, value]) => ({type: 'mdxJsxAttribute', name, value})),
      children: [],
    } as Node;
  } catch (error) {
    throw new Error(`${where}: Mermaid could not draw this diagram. ${(error as Error).message}`);
  }
}
