import {describe, expect, it} from 'vitest';
import {
  bestWorkers,
  chanceToWait,
  DEFAULTS,
  normalize,
  responseFactor,
  simulate,
  speedup,
  summarize,
} from '../../src/viz/models/scaling-curves';

describe('waiting', () => {
  it('one server: response time is 1 / (1 - busy) service times', () => {
    expect([0, 0.5, 0.8, 0.9, 0.95].map((busy) => responseFactor(busy, 1))).toEqual([
      1,
      2,
      expect.closeTo(5, 10),
      expect.closeTo(10, 10),
      expect.closeTo(20, 10),
    ]);
  });

  it('several servers: matches table 5.1 of Adan and Resing, Queueing Systems (2015)', () => {
    // Servers, chance to wait, mean wait in service times, all at 90% busy.
    const table = [
      [1, 0.9, 9.0],
      [2, 0.85, 4.26],
      [5, 0.76, 1.53],
      [10, 0.67, 0.67],
      [20, 0.55, 0.28],
    ] as const;
    for (const [servers, chance, wait] of table) {
      expect(chanceToWait(0.9, servers)).toBeCloseTo(chance, 2);
      // The table rounds 1.525 up to 1.53.
      expect(Math.abs(responseFactor(0.9, servers) - 1 - wait)).toBeLessThan(0.0051);
    }
  });

  it('two servers at 50%, by hand: 1 of 3 requests waits', () => {
    // Offered load a = 1: (a² / 2) / (1 - 0.5) = 1, divided by 1 + a + 1 = 3.
    expect(chanceToWait(0.5, 2)).toBeCloseTo(1 / 3, 10);
  });

  it("gives the numbers of the lesson, and they agree with Little's law", () => {
    const at = (busyPct: number, servers = 1) => simulate({busyPct, servers});
    expect([50, 70, 80, 90, 95].map((busy) => Math.round(at(busy).responseMs))).toEqual([100, 167, 250, 500, 1000]);
    expect(at(90).perSecond).toBeCloseTo(18, 10);
    // One server that is 90% busy holds 0.9 / 0.1 = 9 requests on average.
    expect(at(90).inSystem).toBeCloseTo(9, 10);
    expect(Math.round(at(90, 10).responseMs)).toBe(83);
    expect(summarize(at(90))).toBe(
      'At 90% busy, a request takes 10.0 times its own work: 500 ms on average, of which 450 ms is waiting.',
    );
  });
});

describe('workers', () => {
  it("without a cost of agreement it is Amdahl's law: 1 / (serial + (1 - serial) / workers)", () => {
    for (const workers of [1, 2, 8, 64, 1000]) {
      expect(speedup(workers, 0.05, 0)).toBeCloseTo(1 / (0.05 + 0.95 / workers), 10);
    }
    expect(speedup(10, 0, 0)).toBe(10);
    expect(speedup(1e9, 0.05, 0)).toBeCloseTo(20, 4);
  });

  it('matches a published fit: the SPEC SDM91 example in the manual of the R package usl', () => {
    const [serial, agree, one] = [0.0277285, 0.0001044, 89.9952383];
    expect(bestWorkers(serial, agree)).toBeCloseTo(96.5, 1);
    expect(one * speedup(96.5, serial, agree)).toBeCloseTo(1880, -1);
    expect(one / serial).toBeCloseTo(3250, -1);
  });

  it('gives the numbers of the lesson', () => {
    const at = (workers: number) => simulate({view: 'workers', workers});
    expect([1, 8, 16, 31, 64].map((n) => at(n).speedup.toFixed(1))).toEqual(['1.0', '5.7', '8.0', '9.0', '7.8']);
    expect([8, 16, 31, 64].map((n) => at(n).amdahl.toFixed(1))).toEqual(['5.9', '9.1', '12.4', '15.4']);
    expect(at(16).best).toBeCloseTo(30.8, 1);
    expect(at(16).amdahlLimit).toBeCloseTo(20, 10);
    expect(summarize(at(64))).toBe('64 workers do the work of 7.8. The most you can get is 9.0, with 31 workers.');
    expect(summarize(simulate({view: 'workers', agreePct: 0}))).toBe('16 workers do the work of 9.1.');
  });

  it('is highest at the best number of workers', () => {
    const best = Math.round(bestWorkers(0.05, 0.001));
    expect(speedup(best, 0.05, 0.001)).toBeGreaterThan(speedup(best - 1, 0.05, 0.001));
    expect(speedup(best, 0.05, 0.001)).toBeGreaterThan(speedup(best + 1, 0.05, 0.001));
  });
});

it('accepts only settings inside the limits', () => {
  expect(normalize(null)).toEqual(DEFAULTS);
  expect(normalize({view: 'odd', busyPct: 100, servers: 0, serviceMs: 'x', workers: 999, serialPct: -1})).toEqual({
    ...DEFAULTS,
    busyPct: 98,
    servers: 1,
    workers: 64,
    serialPct: 0,
  });
  expect(Number.isFinite(simulate({busyPct: 98, servers: 20}).responseMs)).toBe(true);
});
