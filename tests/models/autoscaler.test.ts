import {expect, it} from 'vitest';
import {DEFAULTS, formula, PRESETS, simulate, summarize, type Input} from '../../src/viz/models/autoscaler';

const run = (over: Partial<Input> = {}) => simulate({...DEFAULTS, ...over});
const changes = (over: Partial<Input> = {}) => run(over).changes.map((c) => [c.atS, c.pods, c.result]);

it('the formula gives the examples of the Kubernetes documentation', () => {
  expect(formula(1, 200, 100)).toBe(2);
  expect(formula(4, 50, 100)).toBe(2);
});

it('the starting point grows in three rounds', () => {
  // 4 pods at 100% of a 50% target double to 8, then to 16. 1,200 over 16 pods is 75%, and 16 x 75 / 50 = 24.
  expect(changes()).toEqual([
    [75, 4, 8],
    [120, 8, 16],
    [165, 16, 24],
    [780, 24, 4],
  ]);
  const first = run().checks.find((c) => c.atS === 75)!;
  expect(first).toMatchObject({over: 4, use: 100, desired: 8});
});

it('counts the refused requests of the starting point', () => {
  // 400 of 1,200 per second are served from 60 s to 105 s, and 800 from 105 s to 150 s.
  const r = run();
  expect(r.shortS).toBe(90);
  expect(r.refused).toBe(800 * 45 + 400 * 45);
  // 480 s at 200 and 420 s at 1,200 are 600,000 requests.
  expect(r.refusedShare).toBeCloseTo(54000 / 600000);
  expect(summarize(r)).toBe('Too few pods are ready for 90 seconds: 54,000 requests are refused (9.0%).');
});

it('does not act while the new pods are starting', () => {
  // At 90 s, 4 ready pods at 100% and 4 starting pods at 0% average to 50%, which is the target.
  const check = run().checks.find((c) => c.atS === 90)!;
  expect(check).toMatchObject({pods: 8, ready: 4, over: 8, use: 50, desired: 8, result: 8, held: 'steady'});
});

it('waits 300 seconds before it removes pods', () => {
  // The last measurement of the peak is read at 480 s, so the window lets go at 780 s.
  const r = run();
  expect(r.checks.find((c) => c.atS === 495)).toMatchObject({desired: 4, result: 24, held: 'window'});
  expect(r.checks.find((c) => c.atS === 765)!.result).toBe(24);
  expect(r.checks.find((c) => c.atS === 780)!.result).toBe(4);
});

it('slow pods make every round longer', () => {
  expect(run({podStartS: 120}).shortS).toBe(270);
  expect(run({podStartS: 120}).shortS).toBeGreaterThan(run().shortS);
});

it('a lower target starts with more pods and grows in bigger steps', () => {
  const r = run({target: 30});
  expect(r.steps[0]!.pods).toBe(7); // 200 / 30, rounded up
  // The formula asks for 24, but one check may at most double 7 pods.
  expect(r.changes[0]).toMatchObject({desired: 24, result: 14, held: 'growth'});
  expect(r.shortS).toBe(45);
});

it('a high target needs more rounds', () => {
  expect(run({target: 80}).shortS).toBe(225);
});

it('waits for new nodes when the running ones are full', () => {
  const r = run({room: 8});
  // The third group of pods is created at 120 s, needs a node for 120 s and then 30 s to start.
  expect(r.steps.find((s) => s.ready > 8)!.startS).toBe(270);
  expect(r.nodesAdded).toBe(2);
  expect(r.shortS).toBe(210);
});

it('enough pods before the peak means no refused request', () => {
  const r = run({minPods: 12});
  expect(r.refused).toBe(0);
  expect(r.changes.at(-1)).toMatchObject({desired: 4, result: 12, held: 'min'});
});

it('a low maximum never catches up', () => {
  const r = run({maxPods: 10});
  expect(r.mostPods).toBe(10);
  expect(r.changes.some((c) => c.held === 'max')).toBe(true);
  expect(summarize(r)).toContain('never catches up');
});

it('nothing changes when traffic does not', () => {
  expect(run({peak: 200}).changes).toEqual([]);
});

it('the minimum cannot exceed the maximum', () => {
  expect(run({minPods: 30, maxPods: 5}).steps.every((s) => s.pods === 5)).toBe(true);
});

it('every example runs and differs from the others', () => {
  const texts = PRESETS.map((preset) => summarize(simulate(preset.input)));
  expect(new Set(texts).size).toBe(PRESETS.length);
});
