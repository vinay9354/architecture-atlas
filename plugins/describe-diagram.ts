/**
 * Lists what a Mermaid diagram shows, as text: every connection, message, state change or value. The list is read
 * from the finished drawing (Mermaid marks its shapes with `data-ast`), so it cannot disagree with the picture.
 */
import {fromHtml} from 'hast-util-from-html';
import type {Element, Root} from 'hast';

export interface Description {
  /** True when the order matters, as in a sequence of messages. */
  ordered: boolean;
  lines: string[];
}

type Attributes = Record<string, string | undefined>;
const attributes = (node: Element) => node.properties as Attributes;

function elements(root: Root | Element): Element[] {
  const found: Element[] = [];
  const visit = (node: Root | Element): void => {
    for (const child of node.children) {
      if (child.type !== 'element') continue;
      found.push(child);
      visit(child);
    }
  };
  visit(root);
  return found;
}

/** Text of a shape. Each line of a label is its own `tspan` or `text`. */
function label(node: Element): string {
  const parts: string[] = [];
  const visit = (at: Element): void => {
    const own = at.children.map((child) => (child.type === 'text' ? child.value : '')).join('');
    if (own.trim()) parts.push(own.trim());
    at.children.forEach((child) => child.type === 'element' && visit(child));
  };
  visit(node);
  // Mermaid may break a long label after a hyphen, as in "KV-" and "cache".
  return parts
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/([a-z\d])- (?=[a-z\d])/gi, '$1-')
    .trim();
}

const number = (value: string | undefined) => Number(value ?? NaN);
const withText = (line: string, text: string) => (text ? `${line}: ${text}` : line);

export function describeDiagram(svg: string, source: string): Description {
  const all = elements(fromHtml(svg, {fragment: true, space: 'svg'}));
  const marked = (prefix: string) => all.filter((node) => attributes(node).dataAst?.startsWith(prefix));
  const kind = source
    .replace(/^\s*(accTitle|accDescr).*$/gm, '')
    .trim()
    .split(/\s/)[0]!;

  if (kind === 'sequenceDiagram') return sequence(marked);
  if (kind === 'erDiagram') return {ordered: false, lines: entities(source)};
  if (kind === 'xychart-beta') return {ordered: false, lines: chart(source)};
  if (kind === 'gantt') return {ordered: false, lines: schedule(source)};
  if (kind === 'quadrantChart') return {ordered: false, lines: quadrants(source)};
  if (kind === 'pie')
    return {
      ordered: false,
      lines: [...source.matchAll(/^\s*"(.+?)"\s*:\s*([\d.]+)/gm)].map(([, name, value]) => `${name}: ${value}`),
    };
  if (kind === 'timeline') return {ordered: true, lines: periods(source)};
  return {ordered: false, lines: graph(all, marked)};
}

function graph(all: Element[], marked: (prefix: string) => Element[]): string[] {
  const names = new Map<string, string>();
  const boxes = marked('s:').map((group) => {
    const rect = elements(group).find((node) => node.tagName === 'rect');
    const {x, y, width, height} = rect ? attributes(rect) : {};
    names.set(attributes(group).dataAst!.slice(2), label(group));
    return {name: label(group), x: number(x), y: number(y), width: number(width), height: number(height)};
  });
  const members = new Map<string, string[]>();
  const connected = new Set<string>();
  const alone: string[] = [];

  for (const node of marked('n:')) {
    const id = attributes(node).dataAst!.slice(2);
    names.set(
      id,
      id.endsWith('start') && id.startsWith('[*]') ? 'Start' : id.startsWith('[*]') ? 'End' : label(node) || id,
    );
    const [, x, y] = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(attributes(node).transform ?? '') ?? [];
    const around = boxes
      .filter((b) => b.x <= number(x) && number(x) <= b.x + b.width && b.y <= number(y) && number(y) <= b.y + b.height)
      .sort((a, b) => a.width * a.height - b.width * b.height)[0];
    if (around?.name) members.set(around.name, [...(members.get(around.name) ?? []), names.get(id)!]);
  }

  const lines: string[] = [];
  for (const edge of marked('e:')) {
    if (edge.children.length === 0) continue; // `~~~` only places shapes; it draws no line
    const {dataAst, dataId} = attributes(edge);
    const [from, to] = dataAst!.slice(2).replace(/#\d+$/, '').split('>') as [string, string];
    connected.add(names.get(from)!).add(names.get(to)!);
    const text = all.find((node) => node !== edge && attributes(node).dataId === dataId && label(node));
    lines.push(withText(`${names.get(from) ?? from} → ${names.get(to) ?? to}`, text ? label(text) : ''));
  }
  for (const node of marked('n:')) {
    const name = names.get(attributes(node).dataAst!.slice(2))!;
    if (!connected.has(name) && ![...members.values()].flat().includes(name)) alone.push(name);
  }
  return [...[...members].map(([group, inside]) => `${group} contains: ${inside.join('; ')}`), ...lines, ...alone];
}

function sequence(marked: (prefix: string) => Element[]): Description {
  const names = new Map(
    marked('p:').map((node) => [
      attributes(node).dataAst!.slice(2),
      label(elements(node).find((n) => n.tagName === 'g') ?? node),
    ]),
  );
  const height = (node: Element) =>
    Math.min(
      ...elements(node)
        .map((n) => number(attributes(n).y ?? attributes(n).y1))
        .filter((y) => y >= 0),
    );
  const rows = [
    ...marked('m:').map((node) => {
      const [from, to] = attributes(node).dataAst!.slice(2).replace(/#\d+$/, '').split('>') as [string, string];
      return {y: height(node), text: withText(`${names.get(from) ?? from} → ${names.get(to) ?? to}`, label(node))};
    }),
    ...marked('note:').map((node) => ({y: height(node), text: `Note: ${label(node)}`})),
    ...marked('f:').map((node) => ({y: height(node), text: `Block: ${label(node)}`})),
    ...marked('st:').map((node) => ({y: height(node), text: `Otherwise: ${label(node)}`})),
  ];
  return {ordered: true, lines: rows.sort((a, b) => a.y - b.y).map((row) => row.text)};
}

const COUNT: Record<string, string> = {
  '||': 'one',
  '|o': 'zero or one',
  'o|': 'zero or one',
  '}|': 'one or more',
  '|{': 'one or more',
  '}o': 'any number of',
  'o{': 'any number of',
};

function entities(source: string): string[] {
  return [...source.matchAll(/^\s*([\w-]+)\s+(\S\S)(?:--|\.\.)(\S\S)\s+([\w-]+)\s*:\s*"?(.*?)"?\s*$/gm)].map(
    ([, left, a, b, right, verb]) => `${COUNT[a!]} ${left} ${verb} ${COUNT[b!]} ${right}`,
  );
}

const list = (text: string) => text.split(',').map((item) => item.trim().replace(/^"|"$/g, ''));

function chart(source: string): string[] {
  const x = /^\s*x-axis\s+(?:"([^"]*)"\s*)?(?:\[(.*)\]|(.*-->.*))\s*$/m.exec(source);
  const y = /^\s*y-axis\s+"([^"]*)"/m.exec(source);
  const labels = x?.[2] ? list(x[2]) : [];
  return [...source.matchAll(/^\s*(line|bar)\s+(?:"([^"]*)"\s*)?\[(.*)\]/gm)].map(([, kind, name, values]) => {
    const points = list(values!).map((value, i) => (labels[i] ? `${labels[i]}: ${value}` : value));
    return `${name ?? (kind === 'bar' ? 'Bars' : 'Line')}, ${y?.[1] ?? 'value'}${x?.[1] ? ` by ${x[1]}` : ''}. ${points.join('; ')}`;
  });
}

function schedule(source: string): string[] {
  let section = '';
  const lines: string[] = [];
  for (const line of source.split('\n')) {
    const heading = /^\s*section (.+)$/.exec(line);
    if (heading) section = heading[1]!;
    const task = /^\s*([^:]+?)\s*:(.+)$/.exec(line);
    if (!heading && task && !/^(title|dateFormat|axisFormat|accTitle|accDescr)\b/.test(line.trim())) {
      lines.push(
        `${section ? `${section}, ` : ''}${task[1]}: ${list(task[2]!)
          .filter((part) => !/^(\w*[a-z]\d*|done|active|crit|milestone)$/.test(part) || /^\d/.test(part))
          .join(', ')}`,
      );
    }
  }
  return lines;
}

function periods(source: string): string[] {
  const lines: string[] = [];
  for (const line of source.split('\n').slice(1)) {
    if (/^\s*(title|section|accTitle|accDescr)\b/.test(line)) continue;
    const [when, ...events] = line.split(/\s:\s/).map((part) => part.replace(/<br\s*\/?>/g, ' ').trim());
    if (when) lines.push(`${when}: ${events.filter(Boolean).join('; ')}`);
    else if (lines.length && events.length) lines.push(`${lines.pop()}; ${events.join('; ')}`);
  }
  return lines;
}

function quadrants(source: string): string[] {
  const axis = (name: string) => new RegExp(`^\\s*${name}-axis\\s+(.*?)\\s*-->\\s*(.*)$`, 'm').exec(source);
  const names = [1, 2, 3, 4].map((n) => new RegExp(`^\\s*quadrant-${n}\\s+(.*)$`, 'm').exec(source)?.[1]?.trim());
  const [x, y] = [axis('x'), axis('y')];
  return [
    ...(x ? [`Left to right: ${x[1]} to ${x[2]}`] : []),
    ...(y ? [`Bottom to top: ${y[1]} to ${y[2]}`] : []),
    ...[...source.matchAll(/^\s*"?(.+?)"?\s*:\s*\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/gm)].map(([, name, a, b]) => {
      const place = Number(b) >= 0.5 ? (Number(a) >= 0.5 ? 0 : 1) : Number(a) >= 0.5 ? 3 : 2;
      return `${name}: ${names[place] ?? 'no quadrant name'} (${a}, ${b})`;
    }),
  ];
}
