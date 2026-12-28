/**
 * Places 10,000 keys on servers in two ways, on a hash ring and with hash modulo N, and counts the keys that change
 * server when a server joins or leaves. There is no randomness: the same servers always give the same result.
 */
export const KEYS = 10000;
export const SPACE = 2 ** 32;
export const NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export const MIN_SERVERS = 2;
export const POINTS = [1, 10, 100, 1000] as const;

/** `before` and `after` are the servers around the last change, in the order they joined. */
export interface Input {
  before: string[];
  after: string[];
  /** How many places each server takes on the ring. */
  points: number;
}
export interface Point {
  at: number;
  server: string;
}
export type Result = ReturnType<typeof compare>;

export const START: Input = {before: ['A', 'B', 'C', 'D'], after: ['A', 'B', 'C', 'D'], points: 1};

/** FNV-1a, then the mixing step of MurmurHash3, so that similar names land far apart. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

let hashes: number[] | undefined;
const keyHashes = (): number[] => (hashes ??= Array.from({length: KEYS}, (_, i) => hash(`key-${i}`)));

export function buildRing(servers: readonly string[], points: number): Point[] {
  return servers
    .flatMap((server) => Array.from({length: points}, (_, i) => ({at: hash(`server-${server}-${i}`), server})))
    .sort((a, b) => a.at - b.at || a.server.localeCompare(b.server));
}

/** The first point at or after the hash. Past the last point, the ring starts again. */
export function ringOwner(ring: readonly Point[], h: number): string {
  let low = 0;
  let high = ring.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (ring[middle]!.at < h) low = middle + 1;
    else high = middle;
  }
  return ring[low === ring.length ? 0 : low]!.server;
}

export const moduloOwner = (servers: readonly string[], h: number): string => servers[h % servers.length]!;

/** The parts of the ring whose owner differs, as [from, to] with from < to, or from > to across zero. */
export function movedArcs(before: readonly Point[], after: readonly Point[]): [number, number][] {
  const stops = [...new Set([...before, ...after].map((point) => point.at))].sort((a, b) => a - b);
  const arcs: [number, number][] = [];
  stops.forEach((to, i) => {
    if (ringOwner(before, to) === ringOwner(after, to)) return;
    const from = stops[i === 0 ? stops.length - 1 : i - 1]!;
    const last = arcs.at(-1);
    if (last && last[1] === from) last[1] = to;
    else arcs.push([from, to]);
  });
  return arcs;
}

export function compare({before, after, points}: Input) {
  const oldRing = buildRing(before, points);
  const ring = buildRing(after, points);
  const load = new Map(after.map((server) => [server, 0]));
  let moved = 0;
  let movedModulo = 0;
  for (const h of keyHashes()) {
    const owner = ringOwner(ring, h);
    load.set(owner, load.get(owner)! + 1);
    if (ringOwner(oldRing, h) !== owner) moved++;
    if (moduloOwner(before, h) !== moduloOwner(after, h)) movedModulo++;
  }
  const counts = [...load.values()];
  return {
    ring,
    arcs: movedArcs(oldRing, ring),
    load: [...load].map(([server, keys]) => ({server, keys})),
    fairShare: KEYS / after.length,
    busiest: Math.max(...counts),
    quietest: Math.min(...counts),
    moved,
    movedModulo,
    /** What has to move if every server holds an equal share before and after. */
    needed: before.length === after.length ? 0 : KEYS / Math.max(before.length, after.length),
    joined: after.find((server) => !before.includes(server)),
    left: before.find((server) => !after.includes(server)),
  };
}

export function addServer(input: Input): Input {
  const free = NAMES.find((name) => !input.after.includes(name));
  return free ? {...input, before: input.after, after: [...input.after, free]} : input;
}

export function removeServer(input: Input, server: string): Input {
  if (input.after.length <= MIN_SERVERS || !input.after.includes(server)) return input;
  return {...input, before: input.after, after: input.after.filter((name) => name !== server)};
}

export const num = (n: number): string => Math.round(n).toLocaleString('en-US');
export const pct = (part: number): string => `${Math.round((part / KEYS) * 100)}%`;

export function summarize(result: Result): string {
  const {joined, left, moved, movedModulo} = result;
  if (!joined && !left) return 'Nothing has changed yet. Add or remove a server.';
  return `Server ${joined ?? left} ${joined ? 'joined' : 'left'}. ${pct(moved)} of the keys moved on the ring, and ${pct(movedModulo)} with hash modulo N.`;
}
