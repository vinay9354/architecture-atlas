/**
 * Replays reads and updates through a cache-aside cache with a time to live and an eviction policy. The random
 * numbers come from a seed, so the same settings always give the same result, as in version 1 of the site.
 */
import {bool, clampInt, clampNumber, copy, loose} from './numbers';

export type Policy = 'lru' | 'lfu' | 'fifo';
export interface Input {
  keys: number;
  skew: number;
  slots: number;
  policy: Policy;
  ttlS: number;
  invalidate: boolean;
  readsPerS: number;
  updatesPerS: number;
  hitMs: number;
  missMs: number;
  coldStart: boolean;
  durationS: number;
  seed: number;
}
interface Entry {
  /** The version of the value when it was cached. */
  v: number;
  /** When the entry expires, in seconds. */
  exp: number;
}
export type Result = ReturnType<typeof simulate>;

export const POLICIES: Policy[] = ['lru', 'lfu', 'fifo'];
export const POLICY_NAMES: Record<Policy, string> = {
  lru: 'LRU (least recently used)',
  lfu: 'LFU (least frequently used)',
  fifo: 'FIFO (first in, first out)',
};
export const LIMITS = {
  keys: [1, 300000],
  skew: [0, 2],
  slots: [1, 300000],
  ttlS: [1, 3600],
  readsPerS: [1, 500],
  updatesPerS: [0, 500],
  hitMs: [0, 1000],
  missMs: [0, 10000],
  durationS: [10, 1200],
  seed: [0, 4294967295],
} as const;

// Defaults: Lab 02's AtlasMart sale-day burst (caching page and Lab 02).
export const DEFAULTS: Input = {
  keys: 50000,
  skew: 1.0,
  slots: 5000,
  policy: 'lru',
  ttlS: 30,
  invalidate: true,
  readsPerS: 210,
  updatesPerS: 70,
  hitMs: 1,
  missMs: 20,
  coldStart: true,
  durationS: 600,
  seed: 2,
};

function withDefaults(over: Partial<Input>): Input {
  return {...copy(DEFAULTS), ...over};
}

export const PRESETS = [
  {
    id: 'sale-day',
    label: 'Sale-day burst (Lab 02)',
    description:
      '50,000 shipments, 210 reads and 70 updates per second, and room for 5,000 entries that live for 30 s.',
    input: copy(DEFAULTS),
  },
  {
    id: 'small-long-ttl',
    label: 'Small cache, 1-hour TTL',
    description:
      'Only 500 slots and a 3,600 s TTL, so eviction decides the hit ratio: compare LRU, LFU, and FIFO here.',
    input: withDefaults({slots: 500, ttlS: 3600}),
  },
  {
    id: 'ttl-only',
    label: 'TTL only, 600 s, no invalidation',
    description: 'A long TTL without delete-on-write: more hits, paid for in stale reads up to 10 minutes old.',
    input: withDefaults({slots: 50000, ttlS: 600, invalidate: false}),
  },
  {
    id: 'average-day',
    label: 'Average day (caching page)',
    description:
      '300,000 shipments read about 4 times a day each (about 14 reads/s, no skew), 1.6 scans a day each: the 30 s TTL caches almost nothing.',
    input: withDefaults({keys: 300000, skew: 0, slots: 300000, readsPerS: 14, updatesPerS: 5.6}),
  },
];

export function normalize(input?: unknown): Input {
  const s = loose(input);
  const d = DEFAULTS;
  return {
    keys: clampInt(s.keys, LIMITS.keys[0], LIMITS.keys[1], d.keys),
    skew: Math.round(clampNumber(s.skew, LIMITS.skew[0], LIMITS.skew[1], d.skew) * 100) / 100,
    slots: clampInt(s.slots, LIMITS.slots[0], LIMITS.slots[1], d.slots),
    policy: POLICIES.includes(s.policy as Policy) ? (s.policy as Policy) : d.policy,
    ttlS: clampNumber(s.ttlS, LIMITS.ttlS[0], LIMITS.ttlS[1], d.ttlS),
    invalidate: bool(s.invalidate, d.invalidate),
    readsPerS: clampNumber(s.readsPerS, LIMITS.readsPerS[0], LIMITS.readsPerS[1], d.readsPerS),
    updatesPerS: clampNumber(s.updatesPerS, LIMITS.updatesPerS[0], LIMITS.updatesPerS[1], d.updatesPerS),
    hitMs: clampNumber(s.hitMs, LIMITS.hitMs[0], LIMITS.hitMs[1], d.hitMs),
    missMs: clampNumber(s.missMs, LIMITS.missMs[0], LIMITS.missMs[1], d.missMs),
    coldStart: bool(s.coldStart, d.coldStart),
    durationS: clampNumber(s.durationS, LIMITS.durationS[0], LIMITS.durationS[1], d.durationS),
    seed: clampInt(s.seed, LIMITS.seed[0], LIMITS.seed[1], d.seed),
  };
}

/** mulberry32: a small, fast, seeded PRNG returning floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cumulative Zipf-like popularity: P(rank i) proportional to 1 / i^s, i = 1..n. */
export function zipfCdf(n: number, s: number): Float64Array {
  const cdf = new Float64Array(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += 1 / Math.pow(i + 1, s);
    cdf[i] = sum;
  }
  for (let i = 0; i < n; i++) cdf[i]! /= sum;
  cdf[n - 1] = 1;
  return cdf;
}

function sampleCdf(cdf: Float64Array, u: number): number {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (cdf[mid]! > u) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** Share of reads that go to the k most popular keys. */
export function topShare(n: number, s: number, k: number): number {
  const nn = clampInt(n, 1, LIMITS.keys[1], 1);
  const kk = clampInt(k, 0, nn, 0);
  if (kk === 0) return 0;
  return zipfCdf(nn, clampNumber(s, LIMITS.skew[0], LIMITS.skew[1], 1))[kk - 1]!;
}

// A cache of fixed capacity (entries). Entries hold { v: version, exp: expiry time }.
// Expired entries stay in their slot until read or evicted (lazy expiry).
export function makeCache(capacity: number, policy: Policy) {
  const map = new Map<number, Entry>(); // key -> entry; insertion order = recency (LRU) or age (FIFO)
  if (policy !== 'lfu') {
    return {
      size: () => map.size,
      peek: (k: number) => map.get(k),
      touch: (k: number) => {
        if (policy === 'lru') {
          const e = map.get(k)!;
          map.delete(k);
          map.set(k, e);
        }
      },
      del: (k: number) => map.delete(k),
      // Returns 1 if an entry was evicted to make room.
      put: (k: number, e: Entry) => {
        let evicted = 0;
        if (map.has(k)) map.delete(k);
        else if (map.size >= capacity) {
          map.delete(map.keys().next().value!);
          evicted = 1;
        }
        map.set(k, e);
        return evicted;
      },
    };
  }
  // LFU with frequency buckets; ties broken by least recently used within a frequency.
  const freq = new Map<number, number>(); // key -> count
  const buckets = new Map<number, Set<number>>(); // count -> Set of keys (insertion order = recency)
  let minFreq = 1;
  function addTo(f: number, k: number) {
    let b = buckets.get(f);
    if (!b) {
      b = new Set();
      buckets.set(f, b);
    }
    b.add(k);
  }
  function removeFrom(f: number, k: number) {
    const b = buckets.get(f);
    if (b) {
      b.delete(k);
      if (b.size === 0) buckets.delete(f);
    }
  }
  function bump(k: number) {
    const f = freq.get(k)!;
    removeFrom(f, k);
    freq.set(k, f + 1);
    addTo(f + 1, k);
    if (f === minFreq && !buckets.has(f)) minFreq = f + 1;
  }
  return {
    size: () => map.size,
    peek: (k: number) => map.get(k),
    touch: (k: number) => {
      bump(k);
    },
    del: (k: number) => {
      if (!map.has(k)) return false;
      removeFrom(freq.get(k)!, k);
      freq.delete(k);
      return map.delete(k);
    },
    put: (k: number, e: Entry) => {
      if (map.has(k)) {
        map.set(k, e);
        bump(k);
        return 0;
      } // refreshed in place keeps its count
      let evicted = 0;
      if (map.size >= capacity) {
        while (!buckets.has(minFreq)) minFreq += 1;
        const victim = buckets.get(minFreq)!.values().next().value!;
        removeFrom(minFreq, victim);
        freq.delete(victim);
        map.delete(victim);
        evicted = 1;
      }
      map.set(k, e);
      freq.set(k, 1);
      addTo(1, k);
      minFreq = 1;
      return evicted;
    },
  };
}

/**
 * Replays Poisson reads (Zipf-like keys) and Poisson updates (uniform keys) through a
 * cache-aside cache. With coldStart false, the same workload runs once unmeasured first.
 */
export function simulate(input?: unknown) {
  const s = normalize(input);
  const rand = mulberry32(s.seed);
  const cdf = zipfCdf(s.keys, s.skew);
  const version = new Int32Array(s.keys);
  const commits = new Map<number, number[]>(); // key -> commit times of versions 1, 2, ...
  const cache = makeCache(s.slots, s.policy);
  const warmS = s.coldStart ? 0 : s.durationS;
  const endS = warmS + s.durationS;
  const nBuckets = 20;
  const bucketS = s.durationS / nBuckets;
  const buckets: {startS: number; reads: number; hits: number}[] = [];
  for (let i = 0; i < nBuckets; i++) buckets.push({startS: i * bucketS, reads: 0, hits: 0});

  let reads = 0,
    hits = 0,
    stale = 0,
    evictions = 0,
    updates = 0,
    staleSumS = 0,
    maxStaleS = 0;
  const R = s.readsPerS;
  const U = s.updatesPerS;
  const gap = (rate: number) => -Math.log(1 - rand()) / rate;
  let nextRead = gap(R);
  let nextUpdate = U > 0 ? gap(U) : Infinity;

  while (true) {
    const isRead = nextRead <= nextUpdate;
    const t = isRead ? nextRead : nextUpdate;
    if (t >= endS) break;
    const measured = t >= warmS;
    if (isRead) {
      nextRead = t + gap(R);
      const k = sampleCdf(cdf, rand());
      const e = cache.peek(k);
      if (e !== undefined && e.exp > t) {
        cache.touch(k);
        if (measured) {
          reads++;
          hits++;
          const b = buckets[Math.min(nBuckets - 1, Math.floor((t - warmS) / bucketS))]!;
          b.reads++;
          b.hits++;
          if (e.v < version[k]!) {
            stale++;
            const age = t - commits.get(k)![e.v]!;
            staleSumS += age;
            if (age > maxStaleS) maxStaleS = age;
          }
        }
      } else {
        const ev = cache.put(k, {v: version[k]!, exp: t + s.ttlS});
        if (measured) {
          reads++;
          evictions += ev;
          buckets[Math.min(nBuckets - 1, Math.floor((t - warmS) / bucketS))]!.reads++;
        }
      }
    } else {
      nextUpdate = t + gap(U);
      const k = Math.floor(rand() * s.keys);
      version[k]! += 1;
      let list = commits.get(k);
      if (!list) {
        list = [];
        commits.set(k, list);
      }
      list.push(t);
      if (s.invalidate) cache.del(k);
      if (measured) updates++;
    }
  }

  const misses = reads - hits;
  const hitRatio = reads > 0 ? hits / reads : 0;
  return {
    input: s,
    reads,
    hits,
    misses,
    updates,
    evictions,
    hitRatio,
    stale,
    staleShare: reads > 0 ? stale / reads : 0,
    meanStalenessS: stale > 0 ? staleSumS / stale : 0,
    maxStalenessS: maxStaleS,
    dbReadsPerS: misses / s.durationS,
    writesPerS: updates / s.durationS,
    meanLatencyMs: s.hitMs + (1 - hitRatio) * s.missMs,
    buckets: buckets.map((b) => ({...b, hitRatio: b.reads > 0 ? b.hits / b.reads : 0})),
    bucketS,
  };
}

/** The arithmetic model from the caching page and Lab 02, for a given hit ratio. */
export function arithmetic(readsPerS: number, hitRatio: number, hitMs: number, missMs: number) {
  const h = clampNumber(hitRatio, 0, 1, 0);
  return {
    dbReadsPerS: clampNumber(readsPerS, 0, Infinity, 0) * (1 - h),
    meanLatencyMs: clampNumber(hitMs, 0, Infinity, 0) + (1 - h) * clampNumber(missMs, 0, Infinity, 0),
  };
}

export function pct(x: number, digits = 1): string {
  return (x * 100).toFixed(digits) + '%';
}
export function num(x: number, digits = 0): string {
  return x.toLocaleString('en-US', {minimumFractionDigits: digits, maximumFractionDigits: digits});
}

export function summarize(r: Result): string {
  return (
    'Hit ratio ' +
    pct(r.hitRatio) +
    ': mean latency ' +
    num(r.meanLatencyMs, 2) +
    ' ms, ' +
    num(r.dbReadsPerS, 1) +
    ' database reads/s (plus ' +
    num(r.writesPerS, 1) +
    ' writes/s), ' +
    pct(r.staleShare, 2) +
    ' of reads stale.'
  );
}
