// @ts-nocheck These tests pass wrong input on purpose, and read results without checking for null.
import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/cache';

const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const pct1 = (x) => r1(x * 100);
const sim = (over) => m.simulate(Object.assign(structuredClone(m.DEFAULTS), over || {}));

it('defaults reproduce the worked example', () => {
  const r = sim();
  assert.equal(r.reads, 126885);
  assert.equal(r.hits, 76360);
  assert.equal(r.misses, 50525);
  assert.equal(pct1(r.hitRatio), 60.2);
  assert.equal(r2(r.meanLatencyMs), 8.96);
  assert.equal(r1(r.dbReadsPerS), 84.2);
  assert.equal(r1(r.writesPerS), 69.8);
  assert.equal(r.stale, 0);
  assert.equal(r.evictions, 27816);
  assert.equal(pct1(r.buckets[0].hitRatio), 56.9);
  assert.equal(pct1(r.buckets[19].hitRatio), 60.3);
  assert.equal(r.buckets.length, 20);
  assert.equal(r.bucketS, 30);
  assert.equal(
    m.summarize(r),
    'Hit ratio 60.2%: mean latency 8.96 ms, 84.2 database reads/s (plus 69.8 writes/s), 0.00% of reads stale.',
  );
});

it('the simulation is deterministic for a seed and changes with the seed', () => {
  assert.deepEqual(sim(), sim());
  assert.notEqual(sim({seed: 3}).hits, sim().hits);
});

it('hit ratio versus cache size rises to a TTL ceiling (worked example table)', () => {
  const sizes = [100, 500, 1000, 2000, 5000, 10000, 50000];
  const got = sizes.map((slots) => pct1(sim({slots}).hitRatio));
  assert.deepEqual(got, [31.5, 47.4, 53.8, 58.8, 60.2, 60.2, 60.2]);
  for (let i = 1; i < got.length; i++) assert.ok(got[i] >= got[i - 1]);
  assert.equal(sim({slots: 50000}).evictions, 0);
});

it('presets are valid and match the worked example', () => {
  assert.ok(m.PRESETS.length >= 2 && m.PRESETS.length <= 4);
  const by = Object.fromEntries(m.PRESETS.map((p) => [p.id, m.simulate(p.input)]));
  for (const p of m.PRESETS) assert.deepEqual(m.normalize(p.input), p.input);
  assert.equal(pct1(by['small-long-ttl'].hitRatio), 47.7);
  const t = by['ttl-only'];
  assert.equal(pct1(t.hitRatio), 82.2);
  assert.equal(r2(t.staleShare * 100), 22.9);
  assert.equal(r1(t.maxStalenessS), 587.4);
  assert.ok(t.maxStalenessS < 600); // bounded by the TTL
  assert.equal(pct1(by['average-day'].hitRatio), 0.1);
  assert.equal(r1(by['average-day'].dbReadsPerS), 14.4);
});

it('eviction policy matters only when the cache is small (1-hour TTL)', () => {
  const small = Object.fromEntries(
    ['lru', 'lfu', 'fifo'].map((p) => [p, pct1(sim({slots: 500, ttlS: 3600, policy: p}).hitRatio)]),
  );
  assert.deepEqual(small, {lru: 47.7, lfu: 55.1, fifo: 43.3});
  const big = Object.fromEntries(
    ['lru', 'lfu', 'fifo'].map((p) => [p, pct1(sim({slots: 5000, ttlS: 3600, policy: p}).hitRatio)]),
  );
  assert.deepEqual(big, {lru: 71.0, lfu: 72.8, fifo: 67.8});
  assert.ok(big.lfu - big.fifo < small.lfu - small.fifo);
});

it('TTL trades hits for stale reads; delete-on-write removes the stale reads', () => {
  const ttls = [1, 10, 30, 120, 600];
  const only = ttls.map((ttlS) => sim({slots: 50000, ttlS, invalidate: false}));
  for (let i = 1; i < only.length; i++) {
    assert.ok(only[i].hitRatio > only[i - 1].hitRatio);
    assert.ok(only[i].stale > only[i - 1].stale);
  }
  only.forEach((r, i) => assert.ok(r.maxStalenessS < ttls[i]));
  const dow = sim({slots: 50000, ttlS: 600});
  assert.equal(dow.stale, 0);
  assert.equal(pct1(dow.hitRatio), 79.2);
});

it('cold start shows warm-up; a warm start does not', () => {
  const cold = sim({ttlS: 3600});
  const warm = sim({ttlS: 3600, coldStart: false});
  assert.equal(pct1(cold.buckets[0].hitRatio), 56.9);
  assert.equal(pct1(cold.buckets[19].hitRatio), 71.8);
  assert.equal(pct1(warm.buckets[0].hitRatio), 71.7);
  assert.ok(warm.hitRatio > cold.hitRatio);
});

it('skew raises the hit ratio and lowers database reads', () => {
  const rs = [0, 0.5, 1, 1.5].map((skew) => sim({skew}));
  for (let i = 1; i < rs.length; i++) {
    assert.ok(rs[i].hitRatio > rs[i - 1].hitRatio);
    assert.ok(rs[i].dbReadsPerS < rs[i - 1].dbReadsPerS);
  }
});

it('one hot document with a short TTL (case study 04 pattern) is almost all hits, stale within the TTL', () => {
  const r = sim({keys: 1, ttlS: 2, invalidate: false, updatesPerS: 1, readsPerS: 500});
  assert.ok(r.hitRatio > 0.998);
  assert.ok(r.staleShare > 0.4);
  assert.ok(r.maxStalenessS <= 2);
});

it('arithmetic model matches the simulation and the Lab 02 figures', () => {
  const r = sim();
  const a = m.arithmetic(r.reads / r.input.durationS, r.hitRatio, 1, 20);
  assert.ok(Math.abs(a.dbReadsPerS - r.dbReadsPerS) < 1e-9);
  assert.ok(Math.abs(a.meanLatencyMs - r.meanLatencyMs) < 1e-9);
  assert.equal(r1(m.arithmetic(210, 0.9, 1, 20).dbReadsPerS), 21);
  assert.equal(r1(m.arithmetic(210, 0.9, 1, 20).meanLatencyMs), 3);
  assert.equal(r1(m.arithmetic(210, 0.99, 1, 20).dbReadsPerS), 2.1);
  // Edge cases
  assert.equal(m.arithmetic(210, 1, 1, 20).dbReadsPerS, 0);
  assert.equal(m.arithmetic(210, 0, 1, 20).meanLatencyMs, 21);
  assert.equal(m.arithmetic(210, 7, 1, 20).dbReadsPerS, 0); // hit ratio clamped to 1
});

it('Zipf popularity and top-k share', () => {
  const cdf = m.zipfCdf(4, 1);
  // weights 1, 1/2, 1/3, 1/4; sum 25/12
  assert.ok(Math.abs(cdf[0] - 12 / 25) < 1e-12);
  assert.equal(cdf[3], 1);
  assert.ok(Math.abs(m.topShare(10, 0, 3) - 0.3) < 1e-12); // uniform
  assert.equal(m.topShare(10, 1, 0), 0);
  assert.equal(m.topShare(10, 1, 10), 1);
  assert.equal(r1(m.topShare(50000, 1, 100) * 100), 45.5);
});

it('cache structures evict by their policy', () => {
  const lru = m.makeCache(2, 'lru');
  lru.put('a', 1);
  lru.put('b', 2);
  lru.touch('a');
  assert.equal(lru.put('c', 3), 1);
  assert.equal(lru.peek('b'), undefined); // least recently used went
  assert.equal(lru.peek('a'), 1);
  const fifo = m.makeCache(2, 'fifo');
  fifo.put('a', 1);
  fifo.put('b', 2);
  fifo.touch('a');
  fifo.put('c', 3);
  assert.equal(fifo.peek('a'), undefined); // oldest went despite the read
  const lfu = m.makeCache(2, 'lfu');
  lfu.put('a', 1);
  lfu.put('b', 2);
  lfu.touch('a');
  lfu.touch('a');
  lfu.touch('b');
  lfu.put('c', 3);
  assert.equal(lfu.peek('b'), undefined); // fewest reads went
  assert.equal(lfu.peek('a'), 1);
  assert.equal(lfu.del('a'), true);
  assert.equal(lfu.size(), 1);
  assert.equal(lfu.put('d', 4), 0); // room after the delete
});

it('mulberry32 is deterministic and in [0, 1)', () => {
  const a = m.mulberry32(7),
    b = m.mulberry32(7);
  for (let i = 0; i < 1000; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});

it('bad input is clamped or replaced by defaults', () => {
  const n = m.normalize({
    keys: 0,
    skew: 9,
    slots: -4,
    policy: 'random',
    ttlS: 'x',
    invalidate: 'false',
    readsPerS: 1e6,
    updatesPerS: -1,
    hitMs: NaN,
    missMs: 1e9,
    coldStart: 0,
    durationS: 1,
    seed: -3,
  });
  assert.deepEqual(n, {
    keys: 1,
    skew: 2,
    slots: 1,
    policy: 'lru',
    ttlS: 30,
    invalidate: false,
    readsPerS: 500,
    updatesPerS: 0,
    hitMs: 1,
    missMs: 10000,
    coldStart: false,
    durationS: 10,
    seed: 0,
  });
  assert.deepEqual(m.normalize(null), structuredClone(m.DEFAULTS));
  // Degenerate but valid runs
  const none = sim({updatesPerS: 0, durationS: 10});
  assert.equal(none.updates, 0);
  assert.equal(none.stale, 0);
  const tiny = sim({keys: 1, slots: 1, durationS: 10, invalidate: false});
  assert.ok(tiny.hitRatio > 0.9);
});
