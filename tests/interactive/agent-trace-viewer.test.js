'use strict';
// Tests for the agent trace viewer model (docs/assets/interactive/agent-trace-viewer.js).
// Traces A and C must match Lab 23's printed output (T2, and T5 with --enforce, seed 23).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const m = require(path.join(__dirname, '..', '..', 'docs', 'assets', 'interactive', 'agent-trace-viewer.js'));
const D = m.DEFAULTS;

test('defaults reproduce the worked example (Lab 23 task T2)', () => {
  const s = m.clampState(D);
  assert.equal(s.traceId, 'refund-eligibility');
  const tr = m.getTrace(s.traceId);
  const t = m.totals(tr, s.pIn, s.pOut);
  assert.equal(tr.steps.length, 10);
  assert.equal(t.modelCalls, 4);
  assert.equal(t.toolCalls, 3);
  assert.equal(t.tokensIn, 6315);
  assert.equal(t.tokensOut, 139);
  assert.equal(t.tokensTotal, 6454);
  assert.equal(t.latencyMs, 4515);
  assert.equal(m.fmtCU(t.cost), '0.003436 CU');
  assert.equal(t.modelMs, 4233);
  assert.equal(t.toolMs, 261);
  assert.deepEqual(t.overBudget, []);
  const chats = tr.steps.filter(m.isModelCall).map((x) => [x.start, x.dur, x.tokensIn, x.tokensOut]);
  assert.deepEqual(chats, [[0, 1535, 1377, 19], [1607, 574, 1483, 23], [2266, 639, 1556, 21], [3027, 1485, 1899, 76]]);
  const tools = tr.steps.filter((x) => x.type === 'tool_call').map((x) => [x.start, x.dur]);
  assert.deepEqual(tools, [[1538, 66], [2184, 79], [2908, 116]]);
  // per-call cost of the first chat span as written by the lab: 0.0007265 CU
  assert.ok(Math.abs(m.stepCost(tr.steps[0], 0.5, 2) - 0.0007265) < 1e-12);
  assert.equal(m.summarize(tr, t), 'Completed: 4,515 ms wall clock, 4 model calls, 3 tool calls, 6,315 tokens in and 139 out, 0.003436 CU.');
});

test('trace C matches Lab 23 T5 with --enforce', () => {
  const tr = m.getTrace('runaway-search');
  const t = m.totals(tr, 0.5, 2);
  assert.equal(t.modelCalls, 8);
  assert.equal(t.toolCalls, 8);
  assert.equal(t.tokensIn, 18878);
  assert.equal(t.tokensOut, 185);
  assert.equal(t.tokensTotal, 19063);
  assert.equal(t.latencyMs, 8211);
  assert.equal(m.fmtCU(t.cost), '0.009809 CU');
  assert.equal(t.status, 'ERROR');
  assert.equal(tr.stopReason, 'budget_exceeded.model_calls');
  // the model-call limit, not the token budget, stops it
  assert.equal(t.modelCalls, m.LIMITS.modelCalls);
  assert.ok(t.tokensTotal < m.LIMITS.tokens);
  const ins = tr.steps.filter(m.isModelCall).map((x) => x.tokensIn);
  assert.equal(ins[0], 1380);
  assert.equal(ins[7], 3544);
  for (let i = 1; i < ins.length; i++) assert.ok(ins[i] > ins[i - 1], 'input tokens climb');
  assert.equal(tr.steps[tr.steps.length - 1].type, 'guardrail');
});

test('trace B: approvals, retry, and guardrail checks', () => {
  const tr = m.getTrace('refund-approval');
  const t = m.totals(tr, 0.5, 2);
  assert.equal(t.modelCalls, 4);
  assert.equal(t.toolCalls, 4);
  assert.equal(t.retries, 1);
  assert.equal(t.tokensIn, 8046);
  assert.equal(t.tokensOut, 191);
  assert.equal(t.tokensTotal, 8237);
  assert.equal(m.fmtCU(t.cost), '0.004405 CU');
  assert.equal(t.latencyMs, 82495);
  assert.equal(t.waitMs, 76000);
  assert.equal(t.activeMs, 6495);
  assert.equal(t.checkMs, 30);
  assert.ok(t.latencyMs <= m.LIMITS.wallClockMs);
  assert.equal(tr.steps.filter((x) => x.type === 'approval').length, 2);
  assert.equal(tr.steps.filter((x) => x.type === 'guardrail').length, 2);
  assert.equal(tr.steps[1].attrs['error.type'], 'timeout');
  assert.equal(tr.steps[1].dur, 2000);
  // model durations follow Lab 23's formula 250 + 0.04 x in + 12 x out (factor 1), rounded
  tr.steps.filter(m.isModelCall).forEach((x) => {
    assert.equal(x.dur, Math.round(250 + 0.04 * x.tokensIn + 12 * x.tokensOut));
  });
});

test('every trace is well formed: ordered, non-overlapping, ends after its last step', () => {
  const types = new Set(m.STEP_TYPES.map((x) => x.id));
  m.TRACES.forEach((tr) => {
    let prevEnd = 0;
    tr.steps.forEach((s, i) => {
      assert.ok(types.has(s.type), `${tr.id} step ${i} type`);
      assert.ok(s.start >= prevEnd, `${tr.id} step ${i} overlaps`);
      assert.ok(s.dur > 0);
      if (!m.isModelCall(s)) assert.equal(s.tokensIn + s.tokensOut, 0);
      prevEnd = s.start + s.dur;
    });
    assert.ok(tr.end >= prevEnd && tr.end - prevEnd <= 3, tr.id);
    assert.ok(['OK', 'ERROR'].includes(tr.status));
    assert.ok(m.totals(tr, 0.5, 2).overBudget.length === 0, 'no trace breaks a limit after the fact');
  });
  // at least one success and one failure
  assert.ok(m.TRACES.some((x) => x.status === 'OK'));
  assert.ok(m.TRACES.some((x) => x.status === 'ERROR'));
});

test('cost scales with prices and is zero at price zero', () => {
  const tr = m.getTrace('refund-eligibility');
  assert.equal(m.totals(tr, 0, 0).cost, 0);
  const a = m.totals(tr, 1, 0).cost;
  assert.ok(Math.abs(a - 6315 / 1e6) < 1e-12);
  const b = m.totals(tr, 0, 1).cost;
  assert.ok(Math.abs(b - 139 / 1e6) < 1e-12);
});

test('state is clamped', () => {
  const s = m.clampState({ traceId: 'nope', pIn: -5, pOut: 'abc', selected: 99, compressWaits: 'yes', filters: { plan: false, bogus: false, tool_call: 'no' } });
  assert.equal(s.traceId, 'refund-eligibility');
  assert.equal(s.pIn, 0);
  assert.equal(s.pOut, 2);
  assert.equal(s.selected, 9);
  assert.equal(s.compressWaits, false);
  assert.equal(s.filters.plan, false);
  assert.equal(s.filters.tool_call, true);
  assert.ok(!('bogus' in s.filters));
  const t = m.clampState({ pIn: 1e9, pOut: '', selected: -4 });
  assert.equal(t.pIn, 1000);
  assert.equal(t.pOut, 2);
  assert.equal(t.selected, 0);
  assert.equal(m.clampState(undefined).compressWaits, true);
  assert.equal(m.clampState({ selected: NaN }).selected, 0);
});

test('stepping skips filtered steps and stops at the ends', () => {
  const tr = m.getTrace('refund-eligibility');
  const all = m.visibleSteps(tr, D.filters);
  assert.equal(all.length, 10);
  assert.equal(m.moveSelection(0, 1, all), 1);
  assert.equal(m.moveSelection(0, -1, all), 0);
  assert.equal(m.moveSelection(9, 1, all), 9);
  assert.equal(m.moveSelection(4, 'first', all), 0);
  assert.equal(m.moveSelection(4, 'last', all), 9);
  const onlyTools = m.visibleSteps(tr, { plan: false, tool_call: true, tool_result: false, guardrail: false, approval: false, final: false });
  assert.deepEqual(onlyTools, [1, 4, 7]);
  assert.equal(m.moveSelection(1, 1, onlyTools), 4);
  // from a hidden step, move to the nearest shown step in the direction of travel
  assert.equal(m.moveSelection(5, 1, onlyTools), 7);
  assert.equal(m.moveSelection(5, -1, onlyTools), 4);
  assert.equal(m.moveSelection(0, -1, onlyTools), 1);
  assert.equal(m.moveSelection(9, 1, onlyTools), 7);
  assert.equal(m.moveSelection(3, 1, []), 3);
  assert.equal(m.moveSelection(1, 'abc', onlyTools), 1);
});

test('layout compresses only approval waits', () => {
  const b = m.getTrace('refund-approval');
  const real = m.layout(b, false);
  assert.equal(real.end, 82495);
  assert.equal(real.removed, 0);
  const comp = m.layout(b, true);
  assert.equal(comp.removed, 76000 - 2 * m.COMPRESSED_WAIT_MS);
  assert.equal(comp.end, 82495 - comp.removed);
  assert.equal(comp.rows.filter((r) => r.compressed).length, 2);
  // steps keep their order and do not overlap after compression
  for (let i = 1; i < comp.rows.length; i++) {
    assert.ok(comp.rows[i].start >= comp.rows[i - 1].start + comp.rows[i - 1].dur);
  }
  const a = m.getTrace('refund-eligibility');
  assert.deepEqual(m.layout(a, true), m.layout(a, false));
});

test('formatting helpers', () => {
  assert.equal(m.fmtMs(4515), '4,515 ms');
  assert.equal(m.fmtMs(82495), '82.5 s');
  assert.equal(m.fmtCU(0), '0.000000 CU');
});
