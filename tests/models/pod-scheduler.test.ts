import {expect, it} from 'vitest';
import {
  addPod,
  decide,
  DEFAULT_REQUEST,
  freeCpu,
  LIMITS,
  removePod,
  summarize,
  type Pod,
  type Request,
  type Scoring,
} from '../../src/viz/models/pod-scheduler';

const ask = (over: Partial<Request> = {}): Request => ({...DEFAULT_REQUEST, ...over});
const place = (count: number, request: Request, scoring: Scoring = 'spread'): Pod[] => {
  let pods: Pod[] = [];
  for (let i = 0; i < count; i++) pods = addPod(pods, request, scoring);
  return pods;
};
const where = (pods: Pod[]) => pods.map((pod) => pod.node);

it('scores the free share of CPU and memory after placement', () => {
  // A1 with 1 CPU and 2 GiB more: 2 of 4 CPU free is 50, 10 of 16 GiB free is 62, and their average is 56.
  const {verdicts, chosen} = decide([], ask(), 'spread');
  expect(verdicts.map((v) => v.score)).toEqual([56, 50, 43, 31]);
  expect(chosen).toBe('A1');
});

it('scores the requested share when packing', () => {
  const {verdicts, chosen} = decide([], ask(), 'pack');
  expect(verdicts.map((v) => v.score)).toEqual([43, 50, 56, 68]);
  expect(chosen).toBe('C1');
});

it('without a rule, three pods miss zone C', () => {
  expect(where(place(3, ask()))).toEqual(['A1', 'A2', 'B1']);
});

it('with a hard zone rule, three pods land in three zones', () => {
  expect(where(place(3, ask({maxSkew: 1})))).toEqual(['A1', 'B1', 'C1']);
});

it('the zone rule can leave a pod pending while CPU is free', () => {
  const pods = place(6, ask({maxSkew: 1}));
  expect(where(pods)).toEqual(['A1', 'B1', 'C1', 'A2', 'B1', undefined]);
  expect(freeCpu(pods)).toBe(4);
  const decision = decide(pods, ask({maxSkew: 1}), 'spread');
  expect(decision.verdicts.map((v) => v.obstacles)).toEqual([['spread'], ['spread'], ['spread'], ['cpu']]);
  expect(summarize(decision)).toBe(
    'The next pod would stay pending. None of the 4 nodes passes: 1 has too little free CPU, 3 would break the zone rule.',
  );
});

it('a looser rule lets that pod in', () => {
  const pods = place(5, ask({maxSkew: 1}));
  expect(decide(pods, ask({maxSkew: 2}), 'spread').chosen).toBe('A1');
});

it('a pod can be larger than the free room on every node', () => {
  const decision = decide([], ask({cpu: 4}), 'spread');
  expect(freeCpu([])).toBe(9);
  expect(decision.chosen).toBeUndefined();
  expect(decision.verdicts.every((v) => v.obstacles.includes('cpu'))).toBe(true);
});

it('memory alone can filter out a node', () => {
  const decision = decide([], ask({memory: 14}), 'spread');
  expect(decision.chosen).toBe('A2');
  expect(summarize(decision)).toBe('The next pod goes to A2, the only node that passes the filters.');
});

it('packing leaves A1 untouched for six pods', () => {
  expect(where(place(6, ask(), 'pack'))).toEqual(['C1', 'B1', 'B1', 'B1', 'A2', 'A2']);
});

it('removing a pod lets a pending pod in', () => {
  const pods = place(6, ask({maxSkew: 1}));
  // Pod 3 ran in zone C. Without it, zone C has no pod and room for one.
  expect(removePod(pods, 3, 'spread').find((pod) => pod.id === 6)?.node).toBe('C1');
  // Without pod 1, zone A has one pod again, so A1 may take the waiting pod.
  expect(removePod(pods, 1, 'spread').find((pod) => pod.id === 6)?.node).toBe('A1');
});

it('stops at the largest number of pods', () => {
  expect(place(LIMITS.pods + 3, ask()).length).toBe(LIMITS.pods);
});
