import {describe, expect, it} from 'vitest';
import {
  ALGORITHMS,
  DEFAULTS,
  makeLimiter,
  makeRequests,
  mostWithin,
  normalize,
  PATTERNS,
  simulate,
  summarize,
  type Algorithm,
} from '../../src/viz/models/rate-limiter';

/** Runs a limiter of 10 requests in 10 seconds and returns what it said to each request. */
const answers = (algorithm: Algorithm, times: number[], capacity = 10): boolean[] =>
  times.map(makeLimiter(algorithm, 10, capacity));
const many = (count: number, at: number): number[] => Array<number>(count).fill(at);
const passed = (list: boolean[]): number => list.filter(Boolean).length;
const of = (input: object) =>
  Object.fromEntries(simulate(input).limiters.map((l) => [l.algorithm, l])) as Record<
    Algorithm,
    ReturnType<typeof simulate>['limiters'][number]
  >;

describe('cases worked out by hand', () => {
  it('a fixed window lets twice the limit pass around its edge', () => {
    expect(passed(answers('fixed', [...many(10, 9_999), ...many(10, 10_000)]))).toBe(20);
    expect(passed(answers('fixed', [...many(11, 0), ...many(11, 9_999)]))).toBe(10);
  });

  it('an exact sliding window frees a place 10 seconds after each request', () => {
    expect(passed(answers('log', [...many(10, 9_999), ...many(10, 10_000)]))).toBe(10);
    expect(answers('log', [...many(10, 5_000), 14_999, 15_000]).slice(-2)).toEqual([false, true]);
  });

  it('an estimated sliding window counts the overlapping part of the previous window', () => {
    // Ten requests in the first window. At 15 s half of that window still counts: 5, so five more may pass.
    expect(passed(answers('counter', [...many(10, 0), ...many(10, 15_000)]).slice(10))).toBe(5);
    // The estimate assumes an even spread. These ten all came at 9.9 s, so 15 passed within 10 seconds.
    expect(passed(answers('counter', [...many(10, 9_900), ...many(10, 15_000)]))).toBe(15);
    // A window without requests in between clears the count.
    expect(passed(answers('counter', [...many(10, 0), ...many(12, 20_000)]).slice(10))).toBe(10);
  });

  it('a token bucket allows a burst of its size and then the refill rate', () => {
    // Full at first: 10 pass. One token returns every second.
    const list = answers('bucket', [...many(12, 0), 999, 1_000, 1_001, 2_000]);
    expect(passed(list.slice(0, 12))).toBe(10);
    expect(list.slice(12)).toEqual([false, true, false, true]);
    // It never holds more than its size, however long the client waits.
    expect(passed(answers('bucket', many(20, 39_000), 3))).toBe(3);
  });

  it('finds the most requests in any stretch of time', () => {
    expect(mostWithin([0, 500, 999, 1_000, 1_400], 1_000)).toBe(4);
    expect(mostWithin([], 1_000)).toBe(0);
  });
});

describe('what the lesson says about the simulator', () => {
  it('two bursts around the edge', () => {
    const r = of({});
    expect(ALGORITHMS.map((a) => r[a].mostInWindow)).toEqual([20, 10, 10, 11]);
    expect(of({capacity: 5}).bucket.accepted).toBe(6);
    expect(summarize(simulate())).toBe(
      'The limit is 10 in 10 seconds. The most that passed in any 10 seconds: 20 with a fixed window, 10 with an exact sliding window, 10 with an estimated one, and 11 with a token bucket.',
    );
  });

  it('twice the limit for a long time', () => {
    const r = of({pattern: 'double'});
    expect(ALGORITHMS.map((a) => r[a].accepted)).toEqual([40, 40, 37, 49]);
    // The full bucket is spent on top of the refill, once.
    expect(r.bucket.mostInWindow).toBe(19);
    const small = of({pattern: 'double', capacity: 1});
    expect([small.bucket.accepted, small.bucket.mostInWindow]).toEqual([40, 10]);
  });

  it('at exactly the limit nobody is rejected, except by the estimate', () => {
    const r = of({pattern: 'steady'});
    expect(ALGORITHMS.map((a) => r[a].accepted)).toEqual([40, 40, 37, 40]);
  });

  it('random traffic', () => {
    const r = of({pattern: 'random'});
    expect(ALGORITHMS.map((a) => r[a].mostInWindow)).toEqual([13, 10, 12, 19]);
  });
});

describe('limits that hold for every setting', () => {
  it('the exact window never exceeds the limit, the fixed one at most doubles it, the bucket adds its size', () => {
    for (const [pattern] of PATTERNS) {
      for (const limit of [5, 7, 10, 13, 20]) {
        for (const capacity of [1, 5, 10, 20]) {
          const r = of({pattern, limit, capacity});
          expect(r.log.mostInWindow).toBeLessThanOrEqual(limit);
          expect(r.fixed.mostInWindow).toBeLessThanOrEqual(2 * limit);
          expect(r.bucket.mostInWindow).toBeLessThanOrEqual(limit + capacity);
          for (const l of Object.values(r)) {
            expect(l.seconds.reduce((sum, s) => sum + s.accepted, 0)).toBe(l.accepted);
            expect(l.seconds.reduce((sum, s) => sum + s.accepted + s.rejected, 0)).toBe(
              makeRequests({pattern, limit, capacity}).length,
            );
          }
        }
      }
    }
  });

  it('accepts only settings inside the limits', () => {
    expect(normalize(null)).toEqual(DEFAULTS);
    expect(normalize({pattern: 'odd', limit: 500, capacity: 0})).toEqual({pattern: 'edge', limit: 20, capacity: 1});
  });
});
