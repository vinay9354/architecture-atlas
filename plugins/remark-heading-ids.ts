/**
 * Gives headings the same ids as version 1 of the site (made with MkDocs), so old links to a section still work.
 * Docusaurus would turn "A / B" into `a--b`; here it is `a-b`.
 */
interface Node {
  type: string;
  value?: string;
  children?: Node[];
  data?: {hProperties?: {id?: string}};
}

const text = (node: Node): string => node.value ?? node.children?.map(text).join('') ?? '';

export function headingId(heading: string): string {
  return heading
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, '-');
}

export default function remarkHeadingIds() {
  return (tree: Node): void => {
    const used = new Set<string>();
    const visit = (node: Node): void => {
      if (node.type === 'heading') {
        const base = headingId(text(node));
        let id = base;
        for (let n = 1; used.has(id); n++) id = `${base}_${n}`;
        used.add(id);
        node.data = {...node.data, hProperties: {...node.data?.hProperties, id}};
      }
      node.children?.forEach(visit);
    };
    visit(tree);
  };
}
