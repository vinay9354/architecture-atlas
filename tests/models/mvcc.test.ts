import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/mvcc';

const values = (state: m.State) =>
  Object.fromEntries(Object.entries(state.rows).map(([row, versions]) => [row, versions.at(-1)!.value]));
const example = (scenario: m.ScenarioId, level: m.Level) => m.replay(scenario, level, m.SCENARIOS[scenario].example);

/** Every way to finish both transactions, with a retry whenever one fails. */
function allRuns(scenario: m.ScenarioId, level: m.Level): m.State[] {
  const ends: m.State[] = [];
  const explore = (state: m.State): void => {
    const steps: m.Step[] = [];
    for (const tx of m.TXS) {
      if (m.canRun(state, tx)) steps.push(tx);
      if (state.tx[tx].status === 'failed') steps.push(`retry ${tx}`);
    }
    if (steps.length === 0) ends.push(state);
    for (const step of steps) explore(m.run(state, step));
  };
  explore(m.start(scenario, level));
  return ends;
}
const result = (state: m.State): string => JSON.stringify([values(state), state.tx.A.vars, state.tx.B.vars]);

it('read committed: the example orders give the three anomalies of the lesson', () => {
  const reread = example('reread', 'read-committed');
  assert.deepEqual([reread.tx.A.vars.first, reread.tx.A.vars.second], [10, 4]);
  assert.match(m.verdict(reread).text, /^Non-repeatable read/);

  const lost = example('lost', 'read-committed');
  assert.deepEqual(values(lost), {stock: 8}); // B waited for A and then wrote 10 - 2
  assert.match(m.verdict(lost).text, /^Lost update.* 8 instead of 5/);

  const skew = example('skew', 'read-committed');
  assert.deepEqual(values(skew), {ana: 0, ben: 0});
  assert.match(m.verdict(skew).text, /^Write skew/);
});

it('repeatable read: one snapshot, and the second writer of a row fails', () => {
  const reread = example('reread', 'repeatable-read');
  assert.deepEqual([reread.tx.A.vars.first, reread.tx.A.vars.second], [10, 10]);
  assert.deepEqual(values(reread), {stock: 4});

  const lost = example('lost', 'repeatable-read');
  assert.equal(lost.tx.B.status, 'failed');
  assert.ok(lost.events.some((event) => event.text.includes(m.UPDATE_ERROR)));
  assert.deepEqual(values(lost), {stock: 7});
  const again = (['retry B', 'B', 'B', 'B'] as const).reduce<m.State>(m.run, lost);
  assert.deepEqual(values(again), {stock: 5});
  assert.equal(m.verdict(again).kind, 'fine');

  assert.match(m.verdict(example('skew', 'repeatable-read')).text, /^Write skew/);
});

it('serializable: the first to commit wins, and the retry sees the new count', () => {
  const skew = example('skew', 'serializable');
  assert.equal(skew.tx.A.status, 'committed');
  assert.equal(skew.tx.B.status, 'failed');
  assert.ok(skew.events.some((event) => event.text.includes(m.SKEW_ERROR)));
  const again = (['retry B', 'B', 'B', 'B'] as const).reduce<m.State>(m.run, skew);
  assert.equal(again.tx.B.vars.count, 1);
  assert.deepEqual(values(again), {ana: 0, ben: 1});
  assert.equal(m.verdict(again).kind, 'fine');
});

it('read committed: an UPDATE that waited uses the newest version of the row', () => {
  const state = example('atomic', 'read-committed');
  assert.ok(state.events.some((event) => event.text.startsWith('Waits')));
  assert.deepEqual(values(state), {stock: 5}); // 10 - 3 = 7, then 7 - 2
});

it('nobody ever reads a value that is not committed', () => {
  const state = m.replay('reread', 'read-committed', ['B', 'A']);
  assert.equal(state.tx.A.vars.first, 10);
});

it('a transaction sees its own change before it commits', () => {
  const state = m.replay('lost', 'repeatable-read', ['A', 'A']);
  assert.equal(m.visible(state, 'A', 'stock').value, 7);
  assert.equal(m.visible(state, 'B', 'stock').value, 10);
});

it('serializable: every possible order ends like one transaction after the other', () => {
  for (const scenario of m.SCENARIO_IDS) {
    const program = m.SCENARIOS[scenario].program;
    const serial = [m.TXS, [...m.TXS].reverse()].map((order) =>
      result(
        m.replay(
          scenario,
          'serializable',
          order.flatMap((tx) => program[tx].map(() => tx)),
        ),
      ),
    );
    const runs = allRuns(scenario, 'serializable');
    assert.ok(runs.length > 1);
    for (const state of runs) {
      assert.ok(serial.includes(result(state)), state.events.map((e) => `${e.tx}: ${e.text}`).join('\n'));
      assert.equal(m.verdict(state).kind, 'fine');
    }
  }
});

it('each level stops exactly the anomalies that the documentation says it stops', () => {
  const possible = (scenario: m.ScenarioId, level: m.Level) =>
    allRuns(scenario, level).some((state) => m.verdict(state).kind === 'problem');
  assert.deepEqual(
    m.SCENARIO_IDS.map((id) => m.LEVELS.map((level) => possible(id, level))),
    [
      [true, false, false], // reread
      [true, false, false], // lost
      [false, false, false], // atomic
      [true, true, false], // skew
    ],
  );
});

it('the example can be continued until nothing is left to run', () => {
  for (const scenario of m.SCENARIO_IDS)
    for (const level of m.LEVELS) {
      let steps: m.Step[] = [];
      for (;;) {
        const next = m.continueExample(m.replay(scenario, level, steps), steps);
        if (!next) break;
        assert.ok(next.length > steps.length);
        steps = next;
      }
      assert.deepEqual(m.replay(scenario, level, steps), example(scenario, level));
    }
  assert.equal(m.continueExample(m.replay('lost', 'read-committed', ['B']), ['B']), undefined);
});

it('a step that is not possible changes nothing', () => {
  const state = m.replay('lost', 'read-committed', ['A', 'B', 'A', 'B']);
  assert.equal(state.tx.B.status, 'waiting');
  assert.equal(m.run(state, 'B'), state);
  assert.equal(m.run(state, 'retry A'), state);
});
