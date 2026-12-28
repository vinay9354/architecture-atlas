/**
 * Traffic jumps up and later falls back, and a Kubernetes Horizontal Pod Autoscaler follows it with its default behavior:
 * a check every 15 s, a tolerance of 10%, at most 4 pods or 100% more per check, and a 300 s window before it removes
 * pods. A pod that was not ready for the whole measurement counts as using nothing when the autoscaler adds pods.
 * Everything happens in steps of 15 s, and nothing is random.
 */

export interface Input {
  /** Requests per second during the peak. */
  peak: number;
  /** Target CPU use, in percent of the request of a pod. */
  target: number;
  minPods: number;
  maxPods: number;
  /** Seconds from creating a pod on a node with room until it is ready. */
  podStartS: number;
  /** Pods of this service that fit on the nodes that already run. */
  room: number;
  /** Seconds until a new node can take pods. */
  nodeStartS: number;
}
export interface Step {
  startS: number;
  demand: number;
  /** Requests per second that the ready pods can serve. */
  capacity: number;
  ready: number;
  /** All pods, including those that are starting or waiting for a node. */
  pods: number;
}
export type Held = 'steady' | 'growth' | 'max' | 'min' | 'window';
export interface Check {
  atS: number;
  /** All pods before the check. */
  pods: number;
  ready: number;
  /** Average use in percent. Starting pods count as 0 when pods are added. */
  use: number;
  /** How many pods the use was averaged over. */
  over: number;
  /** What the formula gives. */
  desired: number;
  /** How many pods there are after the check. */
  result: number;
  /** The rule that changed or blocked the result of the formula. */
  held?: Held;
}
export type Result = ReturnType<typeof simulate>;

export const STEP_S = 15;
export const RUN_S = 900;
export const JUMP_S = 60;
export const FALL_S = 480;
/** Requests per second before and after the peak. */
export const BASE = 200;
/** One pod serves this many requests per second when it uses all the CPU it requested, and cannot use more. */
export const PER_POD = 100;
export const PODS_PER_NODE = 8;
const TOLERANCE = 0.1;
const WINDOW_S = 300;

export const LIMITS = {
  peak: [200, 3000],
  target: [30, 90],
  minPods: [1, 30],
  maxPods: [1, 60],
  podStartS: [15, 180],
  room: [4, 60],
  nodeStartS: [30, 300],
} as const;
export const DEFAULTS: Input = {
  peak: 1200,
  target: 50,
  minPods: 2,
  maxPods: 40,
  podStartS: 30,
  room: 40,
  nodeStartS: 120,
};
export const PRESETS = [
  {
    id: 'start',
    label: 'Starting point',
    description: 'Traffic goes from 200 to 1,200 requests per second. The target is 50%, and a pod starts in 30 s.',
    input: DEFAULTS,
  },
  {
    id: 'slow-pods',
    label: 'Slow pods',
    description: 'The same, but a pod needs 120 s to start.',
    input: {...DEFAULTS, podStartS: 120},
  },
  {
    id: 'full-nodes',
    label: 'Full nodes',
    description: 'Only 8 pods fit on the running nodes, and a new node takes 120 s.',
    input: {...DEFAULTS, room: 8},
  },
  {
    id: 'headroom',
    label: 'Room kept free',
    description: 'At least 12 pods run all the time, enough for the peak.',
    input: {...DEFAULTS, minPods: 12},
  },
];

/** The formula in the documentation: ceil(current pods x measured use / target use). */
export const formula = (pods: number, use: number, target: number): number => Math.ceil((pods * use) / target);

export function simulate(input: Input) {
  const {target, podStartS, nodeStartS} = input;
  const maxPods = input.maxPods;
  const minPods = Math.min(input.minPods, maxPods);
  const limit = (pods: number): number => Math.min(maxPods, Math.max(minPods, pods));

  /** Places for one pod each. Nodes that were added stay until the end. */
  const slots: {freeAt: number; readyAt?: number}[] = Array.from({length: input.room}, () => ({freeAt: 0}));
  const running = () => slots.filter((slot) => slot.readyAt !== undefined);
  let nodesAdded = 0;
  const add = (count: number, now: number, startS: number): void => {
    for (let i = 0; i < count; i++) {
      let slot = slots.find((s) => s.readyAt === undefined);
      if (!slot) {
        nodesAdded++;
        for (let j = 0; j < PODS_PER_NODE; j++) slots.push({freeAt: now + nodeStartS});
        slot = slots.at(-PODS_PER_NODE)!;
      }
      slot.readyAt = Math.max(now, slot.freeAt) + startS;
    }
  };
  const remove = (count: number): void => {
    const newestFirst = running().sort((a, b) => b.readyAt! - a.readyAt!);
    for (const slot of newestFirst.slice(0, count)) slot.readyAt = undefined;
  };

  const first = limit(Math.ceil(BASE / target));
  add(first, 0, 0);
  // The pods that run at the start are ready, whatever node they are on.
  for (const slot of running()) slot.readyAt = 0;

  const recent: {atS: number; desired: number}[] = [{atS: 0, desired: first}];
  const steps: Step[] = [];
  const checks: Check[] = [];

  for (let now = 0; now < RUN_S; now += STEP_S) {
    const before = steps.at(-1);
    if (before) {
      const pods = running().length;
      const {ready} = before;
      const served = Math.min(before.demand, before.capacity);
      const percent = (over: number): number => Math.floor((served * 100) / (over * PER_POD));

      let over = ready;
      let use = percent(ready);
      let desired = pods;
      if (use > target && ready < pods) {
        over = pods;
        use = percent(pods);
        if (use / target > 1 + TOLERANCE) desired = formula(over, use, target);
      } else if (Math.abs(use / target - 1) > TOLERANCE) {
        desired = formula(over, use, target);
      }

      recent.push({atS: now, desired});
      let result = desired;
      let held: Held | undefined;
      if (desired > pods) {
        const most = Math.max(pods + 4, pods * 2);
        if (result > most) [result, held] = [most, 'growth'];
        if (result > maxPods) [result, held] = [maxPods, 'max'];
      } else if (desired < pods) {
        const highest = Math.max(...recent.filter((r) => r.atS > now - WINDOW_S).map((r) => r.desired));
        if (highest > result) [result, held] = [Math.min(pods, highest), 'window'];
        if (result < minPods) [result, held] = [minPods, 'min'];
      } else held = 'steady';

      if (result > pods) add(result - pods, now, podStartS);
      if (result < pods) remove(pods - result);
      checks.push({atS: now, pods, ready, use, over, desired, result, held});
    }

    const ready = running().filter((slot) => slot.readyAt! <= now).length;
    const demand = now >= JUMP_S && now < FALL_S ? input.peak : BASE;
    steps.push({startS: now, demand, capacity: ready * PER_POD, ready, pods: running().length});
  }

  const sum = (value: (step: Step) => number): number => steps.reduce((total, step) => total + value(step), 0);
  const asked = sum((s) => s.demand * STEP_S);
  const refused = sum((s) => Math.max(0, s.demand - s.capacity) * STEP_S);
  return {
    input,
    steps,
    checks,
    /** Checks that changed the number of pods. */
    changes: checks.filter((check) => check.result !== check.pods),
    shortS: sum((s) => (s.demand > s.capacity ? STEP_S : 0)),
    refused,
    refusedShare: refused / asked,
    mostPods: Math.max(...steps.map((s) => s.pods)),
    podMinutes: sum((s) => (s.pods * STEP_S) / 60),
    nodesAdded,
  };
}

export const num = (x: number): string => x.toLocaleString('en-US', {maximumFractionDigits: 0});
export const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function summarize(r: Result): string {
  if (r.shortS === 0) return 'There are always enough pods, so no request is refused.';
  const end = r.steps.find((step) => step.startS === FALL_S - STEP_S)!;
  const refused = `${num(r.refused)} requests are refused (${(r.refusedShare * 100).toFixed(1)}%)`;
  return end.demand > end.capacity
    ? `The service never catches up during the peak: ${refused}.`
    : `Too few pods are ready for ${num(r.shortS)} seconds: ${refused}.`;
}
