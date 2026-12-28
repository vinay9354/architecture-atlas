/**
 * How the design of a photo-sharing service grows with its load. Plain arithmetic: each of five designs has limits,
 * and the model picks the simplest design that keeps every part below 70% of its limit. Every number is an assumption.
 */
import {clampNumber, copy, loose} from './numbers';

export interface Input {
  users: number;
  activePct: number;
  requests: number;
  uploads: number;
  peak: number;
  photoMb: number;
  queries: number;
  cachePct: number;
  serverPerS: number;
  diskTb: number;
  readsPerS: number;
  writesPerS: number;
  dbTb: number;
}
export type LimitId = 'server' | 'disk' | 'reads' | 'writes' | 'data';
export interface Limit {
  id: LimitId;
  name: string;
  load: number;
  /** The most that this design can carry. */
  max: number;
  unit: string;
  /** Load divided by the most it can carry. */
  use: number;
}
export type Result = ReturnType<typeof grow>;
type Row = 'front' | 'work' | 'data';
export interface Part {
  name: string;
  count: number;
  row: Row;
  why: string;
  /** The first design that has this part. */
  since: number;
}

export const SIZES = [
  [1_000, '1,000'],
  [100_000, '100,000'],
  [1_000_000, '1 million'],
  [10_000_000, '10 million'],
  [100_000_000, '100 million'],
] as const;
export const DESIGNS = [
  'One server',
  'Separate database and photo storage',
  'Several servers, cache and content delivery network',
  'Read replicas, queue and workers',
  'Partitioned data in several regions',
] as const;
export const LIMITS = {
  activePct: [1, 100],
  requests: [1, 1000],
  uploads: [0, 50],
  peak: [1, 20],
  photoMb: [0.05, 50],
  queries: [1, 100],
  cachePct: [0, 99],
  serverPerS: [10, 10000],
  diskTb: [0.1, 100],
  readsPerS: [100, 200000],
  writesPerS: [100, 100000],
  dbTb: [0.1, 100],
} as const;
export const DEFAULTS: Input = {
  users: 1_000_000,
  activePct: 20,
  requests: 50,
  uploads: 1,
  peak: 3,
  photoMb: 0.5,
  queries: 10,
  cachePct: 80,
  serverPerS: 300,
  diskTb: 1,
  readsPerS: 5000,
  writesPerS: 2000,
  dbTb: 5,
};

/** Fixed assumptions. */
export const TARGET = 0.7;
export const DAYS = 365;
export const WRITES_PER_UPLOAD = 5;
export const KB_PER_PHOTO = 1;
export const MAX_REPLICAS = 10;
const DAY_S = 86_400;

const LIMIT_NAMES: Record<LimitId, string> = {
  server: 'Requests on the application servers',
  disk: 'Photos on the disk of the server',
  reads: 'Reads from the database',
  writes: 'Writes to the database',
  data: 'Data in the database',
};
/** For the middle of a sentence. */
export const LIMIT_WORDS: Record<LimitId, string> = {
  server: 'the application server',
  disk: 'the disk with the photos',
  reads: 'reading from the database',
  writes: 'writing to the database',
  data: 'the size of the database',
};

export function normalize(input?: unknown): Input {
  const s = loose(input);
  const out = {users: clampNumber(s.users, 1, 1e9, DEFAULTS.users)} as Input;
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    out[key] = clampNumber(s[key], LIMITS[key][0], LIMITS[key][1], DEFAULTS[key]);
  }
  return out;
}

/** Requests, writes and storage that follow from the number of users. */
export function load(s: Input) {
  const active = (s.users * s.activePct) / 100;
  const averagePerS = (active * s.requests) / DAY_S;
  const uploadsPerDay = active * s.uploads;
  return {
    active,
    averagePerS,
    peakPerS: averagePerS * s.peak,
    uploadsPerS: (uploadsPerDay / DAY_S) * s.peak,
    photosTb: (uploadsPerDay * DAYS * s.photoMb) / 1e6,
    dataTb: (uploadsPerDay * DAYS * KB_PER_PHOTO) / 1e9,
  };
}

const needed = (amount: number, each: number, least: number): number =>
  Math.max(least, Math.ceil(amount / (each * TARGET) - 1e-9));

/** The load on every limited part of one design (1 to 5), and how many of each part it has. */
export function check(s: Input, design: number) {
  const l = load(s);
  const queriesPerS = l.peakPerS * s.queries * (design >= 3 ? 1 - s.cachePct / 100 : 1);
  const dbWritesPerS = l.uploadsPerS * WRITES_PER_UPLOAD;
  const partitions =
    design < 5
      ? 1
      : Math.max(
          needed(dbWritesPerS, s.writesPerS, 1),
          needed(l.dataTb, s.dbTb, 1),
          needed(queriesPerS, s.readsPerS * MAX_REPLICAS, 1),
        );
  const replicas =
    design < 4 ? 0 : Math.min(MAX_REPLICAS, needed(queriesPerS / partitions, s.readsPerS, design < 5 ? 1 : 2));
  // From design 3 on, more application servers can always be added.
  const servers = design < 3 ? 1 : needed(l.peakPerS, s.serverPerS, 2);
  const limits: Limit[] = [];
  const add = (id: LimitId, amount: number, max: number, unit: string): void => {
    limits.push({id, name: LIMIT_NAMES[id], load: amount, max, unit, use: amount / max});
  };
  add('server', l.peakPerS, s.serverPerS * servers, 'per second');
  if (design === 1) add('disk', l.photosTb, s.diskTb, 'TB');
  add('reads', queriesPerS, s.readsPerS * partitions * Math.max(1, replicas), 'per second');
  add('writes', dbWritesPerS, s.writesPerS * partitions, 'per second');
  add('data', l.dataTb, s.dbTb * partitions, 'TB');
  return {limits, servers, replicas, partitions};
}

/** The limit that this design reaches first when only the number of users grows. */
export function firstLimit(s: Input, design: number): {limit: Limit; atUsers: number} {
  const fixed = check(s, design).limits.filter(({id}) => design < 3 || id !== 'server');
  // Replicas can be added up to a maximum, so compare with that maximum.
  const limits = fixed.map((limit) => {
    if (limit.id !== 'reads' || design !== 4) return limit;
    const max = s.readsPerS * MAX_REPLICAS;
    return {...limit, max, use: limit.load / max};
  });
  const limit = limits.reduce((a, b) => (b.use > a.use ? b : a));
  return {limit, atUsers: limit.use > 0 ? (s.users * TARGET) / limit.use : Infinity};
}

/** One server with a disk also shares its memory and processor with the database; that is not modeled. */
export function grow(input?: unknown) {
  const s = normalize(input);
  const fits = (design: number): boolean => check(s, design).limits.every(({use}) => use <= TARGET + 1e-9);
  const design = [1, 2, 3, 4].find(fits) ?? 5;
  const now = check(s, design);
  return {
    input: s,
    load: load(s),
    design,
    ...now,
    parts: partsOf(design, now),
    /** Why the design before this one is not enough. */
    before: design > 1 ? firstLimit(s, design - 1) : undefined,
    /** What ends this design. The fifth one grows by adding partitions. */
    next: design < 5 ? firstLimit(s, design) : undefined,
  };
}

function partsOf(design: number, n: {servers: number; replicas: number; partitions: number}): Part[] {
  const parts: Part[] = [];
  const add = (since: number, row: Row, name: string, count: number, why: string): void => {
    if (design >= since) parts.push({since, row, name, count, why});
  };
  add(5, 'front', 'Region', 2, 'Closer to users, and a second place if one region is lost');
  add(3, 'front', 'Content delivery network', 1, 'Sends photos from places near the users');
  add(3, 'front', 'Load balancer', 1, 'Spreads requests and skips broken servers');
  add(
    1,
    'work',
    'Application server',
    n.servers,
    design < 3 ? 'Runs the program' : 'Any server can answer any request',
  );
  add(3, 'work', 'Cache', 1, 'Answers repeated reads from memory');
  add(4, 'work', 'Queue and workers', 1, 'Resize photos later, outside the request');
  if (design === 1) {
    add(1, 'data', 'Database and photos on the same machine', 1, 'Simple, but one broken machine stops everything');
    return parts;
  }
  add(2, 'data', 'Photo storage', 1, 'Object storage, which grows without a new disk');
  add(2, 'data', 'Backups', 1, 'Copies elsewhere, tested by restoring them');
  if (design < 5) add(2, 'data', 'Database', 1, 'Its own machine, so it can grow alone');
  add(5, 'data', 'Database partition', n.partitions, 'Each one holds a part of the users and takes their writes');
  add(4, 'data', design < 5 ? 'Read replica' : 'Read replica per partition', n.replicas, 'Copies that share the reads');
  return parts;
}

/** Three significant digits at most, with a thousands separator. */
export function short(x: number): string {
  if (!Number.isFinite(x)) return 'no limit';
  return Number(x.toPrecision(3)).toLocaleString('en-US', {maximumFractionDigits: 3});
}
export function storage(tb: number): string {
  if (tb >= 1000) return `${short(tb / 1000)} PB`;
  return tb >= 1 ? `${short(tb)} TB` : `${short(tb * 1000)} GB`;
}
export function people(n: number): string {
  if (n >= 1e9) return `${short(n / 1e9)} billion`;
  return n >= 1e6 ? `${short(n / 1e6)} million` : short(n);
}
export const percent = (use: number): string => `${short(use * 100)}%`;

export function summarize({input, load: l, design}: Result): string {
  return `${people(input.users)} users: ${short(l.peakPerS)} requests per second at the peak and ${storage(l.photosTb)} of new photos a year. Design ${design} of 5 is enough: ${DESIGNS[design - 1]!.toLowerCase()}.`;
}

export const withSize = (input: Input, users: number): Input => ({...copy(input), users});
