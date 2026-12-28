/**
 * Sends the same stream of requests through a load balancer four times, once per way of choosing a server.
 * Each server handles one request at a time, in order of arrival. Requests arrive at random moments and need a
 * random amount of work. The random numbers come from a seed, so the same settings always give the same result.
 */
import {clampInt, clampNumber, loose} from './numbers';
import {nextRandom} from './random';

export type Policy = 'round-robin' | 'random' | 'least-connections' | 'two-choices';
/** What is wrong with server 1. A failing server answers every request with an error, very quickly. */
export type Condition = 'healthy' | 'slow' | 'failing';
export interface Input {
  servers: number;
  /** Requests per second, as a percentage of what the servers can handle when all are healthy. */
  loadPct: number;
  condition: Condition;
  /** How many times longer server 1 takes for each request when it is slow. */
  slowdown: number;
}
/** One request: when it arrives, and how long a healthy server works on it. */
export interface Job {
  atMs: number;
  workMs: number;
}
/** How long a server needs for a job. */
export type Server = (workMs: number) => number;
export interface ServerResult {
  requests: number;
  /** The most requests that were waiting or being handled here at one moment. */
  mostInFlight: number;
}
export interface PolicyResult {
  policy: Policy;
  servers: ServerResult[];
  requests: number;
  errors: number;
  medianMs: number;
  p99Ms: number;
  meanMs: number;
}
export type Result = ReturnType<typeof simulate>;

/** Mean time a healthy server needs for a request. */
export const WORK_MS = 100;
/** Time a failing server needs to send an error. */
export const ERROR_MS = 5;
export const RUN_S = 60;
const SEED = 7;

export const POLICIES: readonly Policy[] = ['round-robin', 'random', 'two-choices', 'least-connections'];
export const POLICY_NAMES: Record<Policy, string> = {
  'round-robin': 'Round robin',
  random: 'Random',
  'two-choices': 'Two choices',
  'least-connections': 'Least connections',
};
export const LIMITS = {servers: [2, 10], loadPct: [10, 95], slowdown: [2, 10]} as const;

export const DEFAULTS: Input = {servers: 5, loadPct: 60, condition: 'slow', slowdown: 4};

export const PRESETS = [
  {
    id: 'healthy',
    label: 'All servers healthy',
    description: 'Five equal servers at 60% load.',
    input: {...DEFAULTS, condition: 'healthy'} as Input,
  },
  {
    id: 'slow',
    label: 'One slow server',
    description: 'Server 1 needs four times as long for every request.',
    input: DEFAULTS,
  },
  {
    id: 'failing',
    label: 'One server fails fast',
    description: `Server 1 answers every request with an error after ${ERROR_MS} ms.`,
    input: {...DEFAULTS, condition: 'failing'} as Input,
  },
];

export function normalize(input?: unknown): Input {
  const s = loose(input);
  const d = DEFAULTS;
  const conditions: Condition[] = ['healthy', 'slow', 'failing'];
  return {
    servers: clampInt(s.servers, LIMITS.servers[0], LIMITS.servers[1], d.servers),
    loadPct: clampNumber(s.loadPct, LIMITS.loadPct[0], LIMITS.loadPct[1], d.loadPct),
    condition: conditions.includes(s.condition as Condition) ? (s.condition as Condition) : d.condition,
    slowdown: clampNumber(s.slowdown, LIMITS.slowdown[0], LIMITS.slowdown[1], d.slowdown),
  };
}

function makeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    const next = nextRandom(state);
    state = next.state;
    return next.value;
  };
}

/** Requests with random gaps and random amounts of work, both exponentially distributed. */
export function makeJobs(perSecond: number, seconds: number, seed = SEED): Job[] {
  const random = makeRandom(seed);
  const exponential = (mean: number): number => -Math.log(1 - random()) * mean;
  const jobs: Job[] = [];
  for (let atMs = exponential(1000 / perSecond); atMs < seconds * 1000; atMs += exponential(1000 / perSecond)) {
    jobs.push({atMs, workMs: exponential(WORK_MS)});
  }
  return jobs;
}

/** The value that the given share of the sorted values does not exceed (nearest rank). */
export function percentile(sorted: readonly number[], share: number): number {
  return sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)] ?? 0;
}

/** Runs one policy. `failing` is the index of the server whose answers are errors. */
export function run(policy: Policy, jobs: readonly Job[], servers: readonly Server[], failing = -1): PolicyResult {
  const random = makeRandom(SEED + 1);
  // For each server: when each of its requests ends, in order, and how many of those have ended already.
  const state = servers.map(() => ({ends: [] as number[], done: 0, most: 0}));
  const inFlight = (index: number, now: number): number => {
    const s = state[index]!;
    while (s.done < s.ends.length && s.ends[s.done]! <= now) s.done++;
    return s.ends.length - s.done;
  };
  const times: number[] = [];
  let next = 0;

  const choose = (now: number): number => {
    const n = servers.length;
    if (policy === 'random') return Math.floor(random() * n);
    if (policy === 'two-choices') {
      const a = Math.floor(random() * n);
      const b = (a + 1 + Math.floor(random() * (n - 1))) % n;
      return inFlight(b, now) < inFlight(a, now) ? b : a;
    }
    // Round robin takes the next server. Least connections uses the same order to break a tie.
    let best = next % n;
    if (policy === 'least-connections') {
      for (let i = 1; i < n; i++) {
        const other = (next + i) % n;
        if (inFlight(other, now) < inFlight(best, now)) best = other;
      }
    }
    next = best + 1;
    return best;
  };

  for (const {atMs, workMs} of jobs) {
    const index = choose(atMs);
    const s = state[index]!;
    const end = Math.max(atMs, s.ends.at(-1) ?? 0) + servers[index]!(workMs);
    s.ends.push(end);
    s.most = Math.max(s.most, inFlight(index, atMs));
    times.push(end - atMs);
  }
  times.sort((a, b) => a - b);
  return {
    policy,
    servers: state.map((s) => ({requests: s.ends.length, mostInFlight: s.most})),
    requests: jobs.length,
    errors: state[failing]?.ends.length ?? 0,
    medianMs: percentile(times, 0.5),
    p99Ms: percentile(times, 0.99),
    meanMs: times.reduce((sum, t) => sum + t, 0) / Math.max(1, times.length),
  };
}

export function simulate(input?: unknown) {
  const s = normalize(input);
  const perSecond = (s.servers * (1000 / WORK_MS) * s.loadPct) / 100;
  const jobs = makeJobs(perSecond, RUN_S);
  const healthy: Server = (workMs) => workMs;
  const first: Server =
    s.condition === 'slow' ? (workMs) => workMs * s.slowdown : s.condition === 'failing' ? () => ERROR_MS : healthy;
  const servers = Array.from({length: s.servers}, (_, i) => (i === 0 ? first : healthy));
  const policies = POLICIES.map((policy) => run(policy, jobs, servers, s.condition === 'failing' ? 0 : -1));
  return {input: s, perSecond, policies};
}

export function time(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function summarize({input, policies}: Result, policy: Policy): string {
  const chosen = policies.find((r) => r.policy === policy)!;
  const share = Math.round((chosen.servers[0]!.requests / chosen.requests) * 100);
  const start = `${POLICY_NAMES[chosen.policy]} sends ${share}% of the requests to server 1`;
  if (input.condition === 'failing') {
    return `${start}, and every one of them fails.`;
  }
  return `${start}. One request in 100 takes ${time(chosen.p99Ms)} or longer.`;
}
