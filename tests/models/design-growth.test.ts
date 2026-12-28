import {describe, expect, it} from 'vitest';
import * as m from '../../src/viz/models/design-growth';

const at = (users: number, over: Partial<m.Input> = {}) => m.grow({...m.DEFAULTS, users, ...over});

describe('load', () => {
  it('follows from the assumptions, by hand for 1 million users', () => {
    const l = m.load(m.DEFAULTS);
    expect(l.active).toBe(200_000); // 20% of 1,000,000
    expect(l.averagePerS).toBeCloseTo(115.74, 2); // 200,000 x 50 / 86,400
    expect(l.peakPerS).toBeCloseTo(347.22, 2); // x 3
    expect(l.uploadsPerS).toBeCloseTo(6.94, 2); // 200,000 / 86,400 x 3
    expect(l.photosTb).toBeCloseTo(36.5, 6); // 200,000 x 365 x 0.5 MB
    expect(l.dataTb).toBeCloseTo(0.073, 6); // 200,000 x 365 x 1 KB
  });

  it('grows in step with the number of users', () => {
    const small = m.load({...m.DEFAULTS, users: 1000});
    const large = m.load({...m.DEFAULTS, users: 100_000_000});
    expect(large.peakPerS / small.peakPerS).toBeCloseTo(100_000);
    expect(large.photosTb).toBeCloseTo(3650);
  });
});

describe('the design for each size', () => {
  it('with the default assumptions, each size needs the next design', () => {
    expect(m.SIZES.map(([users]) => at(users).design)).toEqual([1, 2, 3, 4, 5]);
  });

  it('names the limit that ended the design before', () => {
    expect(m.SIZES.map(([users]) => at(users).before?.limit.id)).toEqual([
      undefined,
      'disk',
      'server',
      'reads',
      'writes',
    ]);
    expect(at(100_000).before!.limit.use).toBeCloseTo(3.65); // 3.65 TB on a 1 TB disk
    expect(at(1_000_000).before!.limit.use).toBeCloseTo(1.157, 3); // 347.2 / 300
    expect(at(10_000_000).before!.limit.use).toBeCloseTo(1.389, 3); // 34,722 x 20% / 5,000
    expect(at(100_000_000).before!.limit.use).toBeCloseTo(1.736, 3); // 694.4 x 5 / 2,000
  });

  it('says when the design will reach 70% of its next limit', () => {
    expect(at(1000).next!.atUsers).toBeCloseTo(19_178, 0); // 0.7 / 0.0365 x 1,000
    expect(at(100_000).next!.atUsers).toBeCloseTo(604_800, 0);
    expect(at(1_000_000).next!.atUsers).toBeCloseTo(5_040_000, 0);
    expect(at(10_000_000).next!.atUsers).toBeCloseTo(40_320_000, 0);
    expect(at(100_000_000).next).toBeUndefined();
  });

  it('changes design exactly where it predicted', () => {
    for (const users of [1000, 100_000, 1_000_000, 10_000_000]) {
      const {design, next} = at(users);
      expect(at(next!.atUsers * 0.999).design).toBe(design);
      expect(at(next!.atUsers * 1.001).design).toBe(design + 1);
    }
  });

  it('counts the parts', () => {
    expect(at(1_000_000)).toMatchObject({servers: 2, replicas: 0, partitions: 1}); // 347.2 / 210 = 1.7
    expect(at(10_000_000)).toMatchObject({servers: 17, replicas: 2, partitions: 1}); // 16.5; 6,944 / 3,500 = 1.98
    expect(at(100_000_000)).toMatchObject({servers: 166, replicas: 7, partitions: 3}); // 165.3; 3,472 / 1,400 = 2.5
  });

  it('keeps every part of the chosen design below 70%', () => {
    for (const [users] of m.SIZES) {
      for (const {use} of at(users).limits) expect(use).toBeLessThanOrEqual(0.7 + 1e-9);
    }
  });
});

describe('changed assumptions', () => {
  it('load decides, not the number of users', () => {
    // One visit a week with few pages and few photos: 1 million quiet users fit a simpler design.
    expect(at(1_000_000, {requests: 5, uploads: 0.1}).design).toBe(2);
    // A chatty product needs more at 100,000 users.
    expect(at(100_000, {requests: 1000}).design).toBe(3);
  });

  it('without a cache, reads end design 3 earlier', () => {
    expect(at(1_000_000, {cachePct: 0}).next!.limit.id).toBe('reads');
    expect(at(1_000_000, {cachePct: 0}).next!.atUsers).toBeCloseTo(5_040_000 / 5, 0);
  });

  it('without uploads, nothing ends the design by writes or size', () => {
    const r = at(1000, {uploads: 0});
    expect(r.load.photosTb).toBe(0);
    expect(r.limits.find(({id}) => id === 'writes')!.use).toBe(0);
  });
});

describe('parts and text', () => {
  it('adds parts and marks the design they came with', () => {
    const names = (users: number) => at(users).parts.map(({name}) => name);
    expect(names(1000)).toHaveLength(2);
    expect(names(1_000_000)).toContain('Load balancer');
    expect(names(10_000_000)).toContain('Queue and workers');
    const last = at(100_000_000).parts.filter(({since}) => since === 5);
    expect(last.map(({name}) => name)).toEqual(['Region', 'Database partition']);
  });

  it('writes numbers in a readable way', () => {
    expect(m.short(34722.2)).toBe('34,700');
    expect(m.short(0.347)).toBe('0.347');
    expect(m.storage(0.0365)).toBe('36.5 GB');
    expect(m.storage(3650)).toBe('3.65 PB');
    expect(m.people(5_040_000)).toBe('5.04 million');
    expect(m.percent(3.65)).toBe('365%');
    expect(m.summarize(at(1000))).toBe(
      '1,000 users: 0.347 requests per second at the peak and 36.5 GB of new photos a year. Design 1 of 5 is enough: one server.',
    );
  });

  it('replaces bad input', () => {
    expect(m.normalize(null)).toEqual(m.DEFAULTS);
    expect(m.normalize({users: 'x', cachePct: 500, uploads: -1})).toMatchObject({
      users: 1_000_000,
      cachePct: 99,
      uploads: 0,
    });
  });
});
