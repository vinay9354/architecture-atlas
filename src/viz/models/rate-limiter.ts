/**
 * Runs the same requests of one client through four rate limiters. Times are whole milliseconds and all counting is
 * done in whole numbers, so there are no rounding surprises.
 */
import {clampInt, loose} from './numbers';
import {nextRandom} from './random';

export type Algorithm = 'fixed' | 'log' | 'counter' | 'bucket';
export type Pattern = 'edge' | 'double' | 'random' | 'steady';
export interface Input {
  pattern: Pattern;
  /** Requests allowed per window. The token bucket gets this many new tokens per window. */
  limit: number;
  /** Tokens that fit in the bucket. */
  capacity: number;
}
export interface Second {
  accepted: number;
  rejected: number;
}
export type Result = ReturnType<typeof simulate>;

export const WINDOW_MS = 10_000;
export const RUN_MS = 40_000;

export const ALGORITHMS: readonly Algorithm[] = ['fixed', 'log', 'counter', 'bucket'];
export const ALGORITHM_NAMES: Record<Algorithm, string> = {
  fixed: 'Fixed window',
  log: 'Sliding window, exact',
  counter: 'Sliding window, estimated',
  bucket: 'Token bucket',
};
export const PATTERNS: readonly (readonly [Pattern, string])[] = [
  ['edge', 'Two bursts around the edge'],
  ['double', 'Steady, twice the limit'],
  ['random', 'Random, twice the limit'],
  ['steady', 'Steady, at the limit'],
];
export const LIMITS = {limit: [5, 20], capacity: [1, 20]} as const;
export const DEFAULTS: Input = {pattern: 'edge', limit: 10, capacity: 10};

export function normalize(input?: unknown): Input {
  const s = loose(input);
  return {
    pattern: PATTERNS.find(([id]) => id === s.pattern)?.[0] ?? DEFAULTS.pattern,
    limit: clampInt(s.limit, LIMITS.limit[0], LIMITS.limit[1], DEFAULTS.limit),
    capacity: clampInt(s.capacity, LIMITS.capacity[0], LIMITS.capacity[1], DEFAULTS.capacity),
  };
}

/** `count` moments spread evenly over the time from `from` to `to`, starting at `from`. */
const evenly = (count: number, from: number, to: number): number[] =>
  Array.from({length: count}, (_, i) => from + Math.floor(((to - from) * i) / count));

/** When the client sends its requests. */
export function makeRequests({pattern, limit}: Input): number[] {
  const windows = RUN_MS / WINDOW_MS;
  if (pattern === 'edge') {
    return [...evenly(limit, WINDOW_MS - 1000, WINDOW_MS), ...evenly(limit, WINDOW_MS, WINDOW_MS + 1000)];
  }
  if (pattern === 'random') {
    const times: number[] = [];
    let state = 5;
    for (;;) {
      const next = nextRandom(state);
      state = next.state;
      const at = (times.at(-1) ?? 0) + Math.ceil((-Math.log(1 - next.value) * WINDOW_MS) / (2 * limit));
      if (at >= RUN_MS) return times;
      times.push(at);
    }
  }
  return evenly(limit * windows * (pattern === 'double' ? 2 : 1), 0, RUN_MS);
}

/** Each limiter is a function that says whether the request at this moment may pass. */
export function makeLimiter(algorithm: Algorithm, limit: number, capacity: number): (now: number) => boolean {
  if (algorithm === 'fixed') {
    let window = -1;
    let count = 0;
    return (now) => {
      const current = Math.floor(now / WINDOW_MS);
      if (current !== window) [window, count] = [current, 0];
      if (count >= limit) return false;
      count++;
      return true;
    };
  }
  if (algorithm === 'log') {
    let log: number[] = [];
    return (now) => {
      log = log.filter((at) => at > now - WINDOW_MS);
      if (log.length >= limit) return false;
      log.push(now);
      return true;
    };
  }
  if (algorithm === 'counter') {
    let window = 0;
    let previous = 0;
    let count = 0;
    return (now) => {
      const current = Math.floor(now / WINDOW_MS);
      if (current !== window) [window, previous, count] = [current, current === window + 1 ? count : 0, 0];
      // The part of the previous window that a sliding window would still cover.
      const overlapMs = WINDOW_MS - (now % WINDOW_MS);
      if (previous * overlapMs + (count + 1) * WINDOW_MS > limit * WINDOW_MS) return false;
      count++;
      return true;
    };
  }
  // One token is WINDOW_MS parts, so `limit` parts arrive every millisecond.
  const full = capacity * WINDOW_MS;
  let parts = full;
  let last = 0;
  return (now) => {
    parts = Math.min(full, parts + (now - last) * limit);
    last = now;
    if (parts < WINDOW_MS) return false;
    parts -= WINDOW_MS;
    return true;
  };
}

/** The most moments that fall in any stretch of the given length. `times` must be sorted. */
export function mostWithin(times: readonly number[], lengthMs: number): number {
  let most = 0;
  let start = 0;
  times.forEach((at, i) => {
    while (times[start]! <= at - lengthMs) start++;
    most = Math.max(most, i - start + 1);
  });
  return most;
}

export function simulate(input?: unknown) {
  const s = normalize(input);
  const requests = makeRequests(s);
  const limiters = ALGORITHMS.map((algorithm) => {
    const allows = makeLimiter(algorithm, s.limit, s.capacity);
    const seconds: Second[] = Array.from({length: RUN_MS / 1000}, () => ({accepted: 0, rejected: 0}));
    const passed = requests.filter((at) => {
      const ok = allows(at);
      seconds[Math.floor(at / 1000)]![ok ? 'accepted' : 'rejected']++;
      return ok;
    });
    return {
      algorithm,
      seconds,
      accepted: passed.length,
      mostInWindow: mostWithin(passed, WINDOW_MS),
    };
  });
  return {input: s, requests: requests.length, limiters};
}

export function summarize({input, limiters}: Result): string {
  const most = (algorithm: Algorithm): number => limiters.find((l) => l.algorithm === algorithm)!.mostInWindow;
  return `The limit is ${input.limit} in 10 seconds. The most that passed in any 10 seconds: ${most('fixed')} with a fixed window, ${most('log')} with an exact sliding window, ${most('counter')} with an estimated one, and ${most('bucket')} with a token bucket.`;
}
