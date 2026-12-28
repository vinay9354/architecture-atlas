import {describe, expect, it} from 'vitest';
import {
  DEFAULTS,
  ERROR_MS,
  makeJobs,
  normalize,
  percentile,
  POLICIES,
  PRESETS,
  run,
  simulate,
  summarize,
  WORK_MS,
  type Job,
  type Policy,
  type Server,
} from '../../src/viz/models/load-balancer';

const healthy: Server = (workMs) => workMs;
const slow: Server = (workMs) => workMs * 4;
const jobs = (...at: number[]): Job[] => at.map((atMs) => ({atMs, workMs: 100}));
const counts = (policy: Policy, list: Job[], servers: Server[]) =>
  run(policy, list, servers).servers.map((s) => s.requests);
const policy = (input: object, name: Policy) => simulate(input).policies.find((r) => r.policy === name)!;

describe('small cases worked out by hand', () => {
  it('round robin takes turns, whatever the servers are doing', () => {
    // Server 1 needs 400 ms. The third request lands on it at 200 ms and waits until 400 ms.
    const result = run('round-robin', jobs(0, 100, 200, 300), [slow, healthy]);
    expect(result.servers.map((s) => s.requests)).toEqual([2, 2]);
    // Times: 400, 100, 600 (200 to 800) and 100.
    expect(result.meanMs).toBe(300);
    expect(result.p99Ms).toBe(600);
    expect(result.servers[0]!.mostInFlight).toBe(2);
  });

  it('least connections avoids the server that is still busy', () => {
    // At 100, 200 and 300 ms server 2 is free again and server 1 is not.
    const result = run('least-connections', jobs(0, 100, 200, 300), [slow, healthy]);
    expect(result.servers.map((s) => s.requests)).toEqual([1, 3]);
    expect(result.meanMs).toBe((400 + 100 + 100 + 100) / 4);
  });

  it('least connections breaks a tie by taking turns', () => {
    expect(counts('least-connections', jobs(0, 1000, 2000, 3000), [healthy, healthy])).toEqual([2, 2]);
  });

  it('two choices between two servers is least connections', () => {
    const list = makeJobs(15, 20);
    const two = run('two-choices', list, [slow, healthy]);
    const least = run('least-connections', list, [slow, healthy]);
    expect(two.servers[0]!.requests / two.requests).toBeCloseTo(least.servers[0]!.requests / least.requests, 1);
  });

  it('counts the answers of a failing server as errors', () => {
    const result = run('round-robin', jobs(0, 100, 200), [() => ERROR_MS, healthy, healthy], 0);
    expect(result.errors).toBe(1);
  });

  it('takes the nearest rank for a percentile', () => {
    const values = Array.from({length: 100}, (_, i) => i + 1);
    expect([percentile(values, 0.5), percentile(values, 0.99), percentile(values, 1)]).toEqual([50, 99, 100]);
    expect(percentile([], 0.5)).toBe(0);
  });
});

describe('agreement with queueing theory', () => {
  const n = 100;
  const load = 0.9;
  const list = makeJobs((n * load * 1000) / WORK_MS, 600, 3);
  const mean = (name: Policy) => run(name, list, Array<Server>(n).fill(healthy)).meanMs / WORK_MS;

  it('a random choice behaves like separate M/M/1 queues: 1 / (1 - 0.9) = 10 service times', () => {
    expect(mean('random')).toBeGreaterThan(9);
    expect(mean('random')).toBeLessThan(11);
  });

  it('two choices come close to the 2.61 service times of the supermarket model', () => {
    // Mitzenmacher 2001: the sum of 0.9 to the power 0, 2, 6, 14, 30, ... (two choices, very many servers).
    const theory = [0, 2, 6, 14, 30, 62, 126].reduce((sum, power) => sum + load ** power, 0);
    expect(theory).toBeCloseTo(2.61, 2);
    expect(mean('two-choices')).toBeGreaterThan(theory * 0.95);
    expect(mean('two-choices')).toBeLessThan(theory * 1.05);
  });
});

describe('what the lesson says about the simulator', () => {
  it('sends the same requests through every policy', () => {
    const {policies, perSecond} = simulate();
    expect(perSecond).toBe(30);
    expect(new Set(policies.map((r) => r.requests)).size).toBe(1);
    for (const r of policies) expect(r.servers.reduce((sum, s) => sum + s.requests, 0)).toBe(r.requests);
    expect(simulate()).toEqual(simulate());
  });

  it('round robin builds a long line at a slow server, the policies that count do not', () => {
    const [rr, two, least] = (['round-robin', 'two-choices', 'least-connections'] as const).map((p) => policy({}, p));
    expect(rr!.servers.map((s) => s.requests)).toEqual([378, 378, 377, 377, 377]);
    expect(rr!.servers[0]!.mostInFlight).toBe(225);
    expect(rr!.p99Ms).toBeGreaterThan(80_000);
    expect(two!.p99Ms).toBeLessThan(2_200);
    expect(least!.p99Ms).toBeLessThan(1_600);
    expect([two!, least!].map((r) => r.servers[0]!.requests)).toEqual([139, 142]);
  });

  it('a server that fails fast attracts requests when the balancer counts connections', () => {
    const failing = {condition: 'failing'};
    const share = (p: Policy) => Math.round((policy(failing, p).errors / policy(failing, p).requests) * 100);
    expect(share('round-robin')).toBe(20);
    expect(share('two-choices')).toBe(30);
    expect(share('least-connections')).toBe(30);
    const busy = policy({...failing, loadPct: 80}, 'least-connections');
    expect(Math.round((busy.errors / busy.requests) * 100)).toBe(35);
  });

  it('with equal servers the order is random, round robin, two choices, least connections', () => {
    const p99 = (p: Policy) => policy({condition: 'healthy'}, p).p99Ms;
    expect(p99('random')).toBeGreaterThan(p99('round-robin'));
    expect(p99('round-robin')).toBeGreaterThan(p99('two-choices'));
    expect(p99('two-choices')).toBeGreaterThan(p99('least-connections'));
  });

  it('puts the result in one sentence', () => {
    expect(summarize(simulate(), 'round-robin')).toBe(
      'Round robin sends 20% of the requests to server 1. One request in 100 takes 81.2 s or longer.',
    );
    expect(summarize(simulate({condition: 'failing'}), 'least-connections')).toBe(
      'Least connections sends 30% of the requests to server 1, and every one of them fails.',
    );
  });
});

it('accepts only settings inside the limits', () => {
  expect(normalize(null)).toEqual(DEFAULTS);
  expect(normalize({servers: 99, loadPct: -5, condition: 'odd', slowdown: 'x'})).toEqual({
    servers: 10,
    loadPct: 10,
    condition: 'slow',
    slowdown: 4,
  });
  for (const preset of PRESETS) expect(normalize(preset.input)).toEqual(preset.input);
  expect(POLICIES).toHaveLength(4);
});
