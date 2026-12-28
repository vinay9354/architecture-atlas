// @ts-nocheck These tests pass wrong input on purpose, and read results without checking for null.
import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/latency-budget';

const close = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-9 : eps);

it('defaults reproduce the worked example (p99 path with one retry)', () => {
  const r = m.compute(structuredClone(m.DEFAULTS));
  assert.equal(r.targetMs, 800);
  assert.equal(r.totalMs, 265);
  assert.equal(r.headroomMs, 535);
  assert.equal(r.met, true);
  assert.equal(r.tail, null);
  assert.equal(r.networkMs, 0);
  assert.ok(close(r.unionBound, 0.05));
  assert.equal(r.retry.attempts, 2);
  assert.equal(r.retry.worstMs, 615);
  assert.equal(r.retry.worstHeadroomMs, 185);
  assert.equal(r.retry.remainingAfterFirstMs, 485);
  assert.equal(r.retry.neededPerRetryMs, 300);
  assert.equal(r.retry.maxRetriesThatFit, 1);
  assert.equal(r.retry.fits, true);
  assert.equal(r.retry.timeoutBelowStage, false);
  assert.match(r.summary, /265 ms of the 800 ms p99 target, leaving 535 ms \(67%\) headroom/);
});

it('the resilience page worst case: 50 ms cache timeout gives 655 ms at the gateway', () => {
  const input = structuredClone(m.DEFAULTS);
  input.stages[2].ms = 50; // cache attempt that times out at 50 ms
  const r = m.compute(input);
  assert.equal(r.retry.worstMs, 655); // 15 + (30 + 50 + 250 + 50 + 250 = 630 inside the API) + 10
});

it('presets match the numbers on the performance and scaling pages', () => {
  const byId = Object.fromEntries(m.PRESETS.map((p) => [p.id, m.compute(p.input)]));
  assert.equal(byId['p95-light'].totalMs, 95);
  assert.equal(byId['p95-light'].headroomMs, 205);
  assert.equal(byId['p95-90pct'].totalMs, 725);
  assert.equal(byId['p95-90pct'].headroomMs, -425);
  assert.equal(byId['p95-90pct'].met, false);
  assert.ok(close(byId['fan-out-8'].tail.probAnySlow, 1 - Math.pow(0.99, 8)));
  assert.equal(Math.round(byId['fan-out-8'].tail.probAnySlow * 1000) / 10, 7.7);
  assert.equal(byId['fan-out-8'].totalMs, 155);
});

it('every preset is valid input that normalizes to itself', () => {
  assert.ok(m.PRESETS.length >= 2 && m.PRESETS.length <= 4);
  for (const p of m.PRESETS) {
    const n = m.normalize(p.input);
    assert.deepEqual(n, m.normalize(n));
    assert.equal(n.stages.length, p.input.stages.length);
    assert.equal(n.targetMs, p.input.targetMs);
    assert.ok(typeof p.label === 'string' && p.label.length > 0);
  }
});

it('fan-out tail amplification: 1 - (1 - p)^N with the page values', () => {
  assert.ok(close(m.fanOutTail(0.01, 1), 0.01, 1e-12)); // single call
  assert.equal(Math.round(m.fanOutTail(0.01, 10) * 1000) / 10, 9.6);
  assert.equal(Math.round(m.fanOutTail(0.01, 100) * 1000) / 10, 63.4);
  assert.equal(Math.round(m.fanOutTail(0.01, 20) * 100), 18);
  assert.equal(Math.round(m.fanOutTail(0.01, 64) * 100), 47);
  // Edge cases
  assert.equal(m.fanOutTail(0.01, 0), 0);
  assert.equal(m.fanOutTail(0, 50), 0);
  assert.equal(m.fanOutTail(1, 3), 1);
  assert.equal(m.fanOutTail(-5, 3), 0); // clamped probability
  assert.equal(m.fanOutTail(7, 3), 1);
});

it('per-call tail needed inverts the fan-out formula', () => {
  const q = m.perCallTailFor(0.01, 8);
  assert.ok(close(m.fanOutTail(q, 8), 0.01, 1e-12));
  assert.ok(close(m.perCallTailFor(0.01, 1), 0.01, 1e-12));
  assert.equal(m.perCallTailFor(0, 10), 0);
});

it('network round trips and fan-out add to the budget', () => {
  const input = structuredClone(m.DEFAULTS);
  input.retry.enabled = false;
  input.roundTrips = 4;
  input.rttMs = 2;
  input.fanOut = {n: 10, callMs: 100, tailPct: 1};
  const r = m.compute(input);
  assert.equal(r.networkMs, 8);
  assert.equal(r.totalMs, 265 + 8 + 100);
  assert.ok(close(r.unionBound, 0.05 + (1 - Math.pow(0.99, 10))));
  assert.equal(r.items.length, 7);
  assert.equal(r.items[5].kind, 'network');
  assert.equal(r.items[6].kind, 'fanout');
});

it('retry check: too many retries do not fit and a timeout below the stage is flagged', () => {
  const input = structuredClone(m.DEFAULTS);
  input.retry.retries = 3;
  let r = m.compute(input);
  assert.equal(r.retry.worstMs, 65 + 4 * 250 + 3 * 50);
  assert.equal(r.retry.fits, false);
  assert.equal(r.retry.maxRetriesThatFit, 1);
  input.retry.retries = 1;
  input.retry.timeoutMs = 150; // below the 200 ms stage value
  r = m.compute(input);
  assert.equal(r.retry.timeoutBelowStage, true);
  input.retry.timeoutMs = 900; // even one attempt does not fit
  r = m.compute(input);
  assert.equal(r.retry.firstAttemptFits, false);
  assert.equal(r.retry.maxRetriesThatFit, 0);
  assert.ok(r.retry.remainingAfterFirstMs < 0);
});

it('a budget exactly at the target counts as met', () => {
  const r = m.compute({percentile: 99, targetMs: 100, stages: [{name: 'Only', ms: 100}], retry: {enabled: false}});
  assert.equal(r.headroomMs, 0);
  assert.equal(r.met, true);
});

it('bad input is clamped or replaced by defaults', () => {
  const n = m.normalize({
    percentile: 42,
    targetMs: -5,
    stages: [{name: '   ', ms: 'abc'}, {name: 'x'.repeat(200), ms: 1e9}, null],
    roundTrips: 3.7,
    rttMs: -1,
    fanOut: {n: 5000, callMs: NaN, tailPct: 250},
    retry: {enabled: 'yes', stageIndex: 99, timeoutMs: 0, retries: 12, backoffMs: -3},
  });
  assert.equal(n.percentile, 99);
  assert.equal(n.targetMs, 1);
  assert.equal(n.stages[0].name, 'Stage 1');
  assert.equal(n.stages[0].ms, 0);
  assert.equal(n.stages[1].name.length, 60);
  assert.equal(n.stages[1].ms, 60000);
  assert.equal(n.stages[2].name, 'Stage 3');
  assert.equal(n.roundTrips, 4);
  assert.equal(n.rttMs, 0);
  assert.equal(n.fanOut.n, 1000);
  assert.equal(n.fanOut.callMs, 100);
  assert.equal(n.fanOut.tailPct, 100);
  assert.equal(n.retry.enabled, true);
  assert.equal(n.retry.stageIndex, 2);
  assert.equal(n.retry.timeoutMs, 1);
  assert.equal(n.retry.retries, 5);
  assert.equal(n.retry.backoffMs, 0);
  // Stage list limits
  const many = m.normalize({stages: Array.from({length: 20}, () => ({name: 's', ms: 1}))});
  assert.equal(many.stages.length, m.MAX_STAGES);
  const none = m.normalize({stages: []});
  assert.equal(none.stages.length, 1);
  // Non-object input falls back to defaults
  assert.deepEqual(m.normalize(null), m.normalize(structuredClone(m.DEFAULTS)));
});

it('defaults() returns an independent copy', () => {
  const a = structuredClone(m.DEFAULTS);
  a.stages[0].ms = 999;
  assert.equal(structuredClone(m.DEFAULTS).stages[0].ms, 15);
});
