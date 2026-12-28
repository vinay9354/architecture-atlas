import {describe, expect, it} from 'vitest';
import {
  arithmetic,
  BUCKET_S,
  BURST_START_S,
  DEFAULTS,
  duration,
  DURATION_S,
  normalize,
  PRESETS,
  simulate,
  summarize,
  type Input,
} from '../../src/viz/models/queue-lag';

const run = (over: Partial<Input> = {}) => simulate({...DEFAULTS, ...over});

describe('a burst without failures', () => {
  // 6 consumers at 200 ms handle 30 per second, and 20 arrive. The burst adds 50 per second for 120 s.
  it('matches the sums on paper', () => {
    const r = run();
    expect(r.capacityPerS).toBe(30);
    expect(r.peakLag).toBeCloseTo((20 + 50 - 30) * 120); // 4,800
    expect(r.peakWaitS).toBeCloseTo(4800 / 30); // 160 s
    expect(r.catchUpS).toBeCloseTo(6000 / (30 - 20)); // 600 s
    expect(r.measuredCatchUpS).toBe(600);
    expect(r.outcome).toBe('caught-up');
    expect(summarize(r)).toBe('The lag peaks at 4,800 messages and is gone 10 minutes after the burst began.');
  });

  it.each([
    [5, 1200],
    [6, 600],
    [7, 400],
    [12, 150],
  ])('with %i consumers it takes %i s', (consumers, seconds) => {
    expect(run({consumers}).measuredCatchUpS).toBe(seconds);
  });

  it('takes the same time for a shorter, steeper burst', () => {
    expect(run({burstS: 60}).measuredCatchUpS).toBe(600);
    expect(run({burstS: 60}).peakLag).toBeCloseTo((20 + 100 - 30) * 60);
  });

  it('never recovers when there is no spare capacity', () => {
    const r = run({consumers: 4});
    expect(r.outcome).toBe('never');
    expect(r.catchUpS).toBeUndefined();
    expect(r.lag).toBeCloseTo(6000);
    expect(summarize(r)).toContain('stays the same');
    expect(summarize(run({consumers: 3}))).toContain('more join every second');
  });

  it('has no lag when the consumers are faster than the burst', () => {
    expect(run({burstS: 600}).outcome).toBe('no-lag'); // 20 + 10 per second is exactly the capacity
    expect(run({consumers: 14}).outcome).toBe('no-lag');
  });

  it('shows the peak in the chart, in the bucket where the burst ends', () => {
    const r = run();
    expect(r.buckets).toHaveLength(DURATION_S / BUCKET_S);
    expect(r.buckets.indexOf(Math.max(...r.buckets))).toBe((BURST_START_S + 120) / BUCKET_S - 1);
  });
});

describe('messages that always fail', () => {
  it('need more attempts, so they use up spare capacity', () => {
    // 10% are tried 5 times: 0.9 + 0.1 × 5 = 1.4 attempts per message, so 28 of 30 per second are taken.
    const sums = arithmetic({...DEFAULTS, failPct: 10});
    expect(sums.attemptsEach).toBeCloseTo(1.4);
    expect(sums.loadPerS).toBeCloseTo(28);
    expect(sums.catchUpS).toBeCloseTo((6000 * 1.4) / 2); // 4,200 s
    expect(run({failPct: 10}).outcome).toBe('later');
  });

  it('go to the dead letter queue after the last attempt', () => {
    const r = run({failPct: 10, maxAttempts: 1});
    expect(r.deadLetters).toBeCloseTo(4200); // 10% of 20 × 1,800 + 6,000
    expect(r.done).toBeCloseTo(37800);
    expect(r.measuredCatchUpS).toBe(600);
  });

  it('are caught up a little sooner than the sum says, because the last retries come after the queue is empty', () => {
    const r = run({failPct: 10, maxAttempts: 3});
    expect(r.catchUpS).toBeCloseTo(1200);
    expect(r.measuredCatchUpS).toBeGreaterThan(1150);
    expect(r.measuredCatchUpS).toBeLessThanOrEqual(1200);
  });

  it('fill the queue without any burst if they are tried forever', () => {
    // 0.4 broken messages per second, each back every 30 s: the spare 10 per second are used up after 750 s.
    const r = run({burst: 0, failPct: 2, maxAttempts: 0});
    expect(r.outcome).toBe('never');
    expect(r.deadLetters).toBe(0);
    expect(r.firstLagS).toBeGreaterThanOrEqual(745);
    expect(r.firstLagS).toBeLessThanOrEqual(785);
    expect(run({burst: 0, failPct: 2}).outcome).toBe('no-lag');
  });
});

it('loses no message', () => {
  for (const over of [{}, {failPct: 10}, {failPct: 25, maxAttempts: 0}, {consumers: 2, failPct: 5, maxAttempts: 10}]) {
    const r = run(over);
    expect(r.done + r.deadLetters + r.retrying + r.lag).toBeCloseTo(r.arrived, 3);
  }
});

it('has valid presets and cleans up bad input', () => {
  for (const {input} of PRESETS) expect(normalize(input)).toEqual(input);
  expect(normalize({consumers: -2, msPerMessage: 'x', failPct: 90, maxAttempts: 99})).toEqual({
    ...DEFAULTS,
    consumers: 1,
    failPct: 50,
    maxAttempts: 10,
  });
  expect(normalize(null)).toEqual(DEFAULTS);
});

it('writes times in the unit a reader would use', () => {
  expect([90, 600, 400, 7200].map(duration)).toEqual(['90 s', '10 minutes', '6.7 minutes', '2 hours']);
});
