// @ts-nocheck These tests pass wrong input on purpose, and read results without checking for null.
import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/consistency';

const run = (over) => m.compute(Object.assign(structuredClone(m.DEFAULTS), over || {}));
const statuses = (r) => r.reads.map((x) => x.status);
const values = (r) => r.reads.map((x) => x.value);

it('defaults (any replica) reproduce the worked example', () => {
  const r = run();
  assert.deepEqual(
    r.reads.map((x) => x.servedBy),
    ['F1', 'F1', 'F2', 'F2'],
  );
  assert.deepEqual(values(r), ['12 Nov', '14 Nov', '12 Nov', '14 Nov']);
  assert.deepEqual(statuses(r), ['stale', 'fresh', 'stale', 'fresh']);
  assert.deepEqual(
    r.reads.map((x) => x.extraMs),
    [0, 0, 2, 2],
  );
  assert.equal(r.backwards, 1);
  assert.equal(r.reads[2].backwards, true);
  assert.match(r.reads[0].note, /read-your-writes violated/);
  assert.equal(r.ackMs, 0);
  assert.equal(r.writeLatencyMs, 2);
  assert.equal(r.summary, 'Any replica: 2 of 4 reads fresh, 2 stale. 1 went backwards.');
  assert.match(r.pacelc.partition, /^PA/);
  assert.match(r.pacelc.normal, /^EL/);
});

it('leader-only reads are always fresh and pay a round trip each', () => {
  const r = run({policy: 'leader'});
  assert.deepEqual(statuses(r), ['fresh', 'fresh', 'fresh', 'fresh']);
  assert.deepEqual(
    r.reads.map((x) => x.extraMs),
    [2, 2, 2, 2],
  );
  assert.match(r.pacelc.normal, /^EC/);
  assert.match(r.pacelc.partition, /^PC/);
});

it('read-your-writes: the writer is always fresh, another client is not', () => {
  const w = run({policy: 'ryw'});
  assert.deepEqual(statuses(w), ['fresh', 'fresh', 'fresh', 'fresh']);
  assert.deepEqual(
    w.reads.map((x) => x.servedBy),
    ['L', 'F1', 'L', 'F2'],
  );
  assert.deepEqual(
    w.reads.map((x) => x.extraMs),
    [2, 0, 2, 2],
  );
  const o = run({policy: 'ryw', reader: 'other'});
  assert.deepEqual(statuses(o), ['stale', 'fresh', 'stale', 'fresh']);
  assert.ok(!o.reads[0].note.includes('read-your-writes violated'));
});

it('quorum: W + R > N finds every acknowledged write; W + R <= N does not', () => {
  const q22 = run({policy: 'quorum', w: 2, r: 2});
  assert.equal(q22.quorumOverlap, true);
  assert.equal(q22.ackMs, 50);
  assert.equal(q22.writeLatencyMs, 52);
  assert.deepEqual(statuses(q22), ['in progress', 'fresh', 'fresh', 'fresh']);
  assert.deepEqual(q22.reads[0].readSet, ['F2', 'F1']); // worst case: latest appliers
  const q11 = run({policy: 'quorum', w: 1, r: 1});
  assert.equal(q11.quorumOverlap, false);
  assert.deepEqual(statuses(q11), ['stale', 'stale', 'stale', 'fresh']);
  const q13 = run({policy: 'quorum', w: 3, r: 1});
  assert.equal(q13.ackMs, 500);
  assert.deepEqual(statuses(q13), ['in progress', 'in progress', 'in progress', 'fresh']);
  const q31 = run({policy: 'quorum', w: 1, r: 3});
  assert.deepEqual(statuses(q31), ['fresh', 'fresh', 'fresh', 'fresh']);
  // Property: with overlap, no read after the acknowledgment is ever stale.
  for (let w = 1; w <= 3; w++) {
    for (let r = 1; r <= 3; r++) {
      const res = run({policy: 'quorum', w, r});
      if (w + r > 3) assert.equal(res.stale, 0, `W=${w} R=${r}`);
    }
  }
});

it('partition: consistency-first policies reject, availability-first ones serve stale data', () => {
  const p = (policy, over) => run(Object.assign({partition: true, partitionAtMs: 0, policy}, over || {}));
  assert.deepEqual(statuses(p('leader')), ['rejected', 'rejected', 'rejected', 'rejected']);
  assert.deepEqual(statuses(p('any')), ['stale', 'stale', 'stale', 'stale']);
  assert.deepEqual(
    p('any').reads.map((x) => x.servedBy),
    ['F1', 'F1', 'F1', 'F1'],
  );
  assert.deepEqual(statuses(p('ryw')), ['rejected', 'rejected', 'rejected', 'rejected']);
  assert.deepEqual(statuses(p('ryw', {reader: 'other'})), ['stale', 'stale', 'stale', 'stale']);
  assert.deepEqual(statuses(p('quorum')), ['rejected', 'rejected', 'rejected', 'rejected']);
  const q21 = p('quorum', {w: 2, r: 1});
  assert.equal(q21.ackMs, 500); // leader and Follower 2 still form a write quorum
  assert.deepEqual(statuses(q21), ['in progress', 'in progress', 'in progress', 'stale']);
  assert.equal(m.applyTimes(m.normalize({partition: true, partitionAtMs: 0})).F1, Infinity);
});

it('a partition after Follower 1 caught up leaves it fresh', () => {
  const r = run({partition: true, partitionAtMs: 200});
  assert.deepEqual(statuses(r), ['stale', 'fresh', 'fresh', 'fresh']);
  assert.equal(r.reads[2].servedBy, 'F1'); // Follower 2 unreachable, rerouted
  const w3 = run({partition: true, partitionAtMs: 20, policy: 'quorum', w: 3, r: 1});
  assert.equal(w3.acknowledged, false);
  assert.equal(w3.writeLatencyMs, null);
  assert.deepEqual(statuses(w3), ['in progress', 'in progress', 'in progress', 'in progress']);
});

it('zero lag makes every policy fresh', () => {
  for (const policy of m.POLICIES) {
    const r = run({policy, lagF1Ms: 0, lagF2Ms: 0, w: 1, r: 1});
    assert.equal(r.fresh, 4, policy);
  }
});

it('presets are valid and normalize to themselves', () => {
  assert.ok(m.PRESETS.length >= 2 && m.PRESETS.length <= 4);
  for (const p of m.PRESETS) {
    assert.deepEqual(m.normalize(p.input), p.input);
    assert.equal(m.compute(p.input).reads.length, 4);
  }
});

it('bad input is clamped or replaced by defaults', () => {
  const n = m.normalize({
    policy: 'nearest',
    reader: 'admin',
    lagF1Ms: -10,
    lagF2Ms: 1e9,
    rttMs: 'x',
    r: 0,
    w: 7.6,
    partition: 'false',
    partitionAtMs: -1,
    reads: [{t: -5, replica: 'F9'}, {t: 'abc', replica: 'L'}, null, {t: 9999, replica: 'F2'}, {t: 1, replica: 'F1'}],
  });
  assert.equal(n.policy, 'any');
  assert.equal(n.reader, 'writer');
  assert.equal(n.lagF1Ms, 0);
  assert.equal(n.lagF2Ms, 5000);
  assert.equal(n.rttMs, 2);
  assert.equal(n.r, 1);
  assert.equal(n.w, 3);
  assert.equal(n.partition, false);
  assert.equal(n.partitionAtMs, 0);
  assert.equal(n.reads.length, m.MAX_READS);
  assert.deepEqual(n.reads[0], {t: 0, replica: 'F1'});
  assert.deepEqual(n.reads[1], {t: 100, replica: 'L'});
  assert.deepEqual(n.reads[2], {t: 300, replica: 'F1'});
  assert.deepEqual(n.reads[3], {t: 5000, replica: 'F2'});
  assert.equal(m.normalize({reads: []}).reads.length, 1);
  assert.deepEqual(m.normalize(null), structuredClone(m.DEFAULTS));
});
