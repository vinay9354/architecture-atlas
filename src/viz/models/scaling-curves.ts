/**
 * Two formulas about growth. The first gives the mean response time of a group of servers with one shared line
 * (the M/M/c queue). The second gives the throughput of a number of workers (the Universal Scalability Law, which is
 * Amdahl's law when the workers have nothing to agree on).
 */
import {clampInt, clampNumber, loose} from './numbers';

export type View = 'waiting' | 'workers';
export interface Input {
  view: View;
  /** How busy the servers are, in percent. */
  busyPct: number;
  servers: number;
  /** Mean time that one server works on a request. */
  serviceMs: number;
  workers: number;
  /** Part of the work that only one worker can do at a time, in percent. */
  serialPct: number;
  /** Cost of keeping each pair of workers in agreement, in percent of the work. */
  agreePct: number;
}
export type Result = ReturnType<typeof simulate>;

export const LIMITS = {
  busyPct: [0, 98],
  servers: [1, 20],
  serviceMs: [1, 1000],
  workers: [1, 64],
  serialPct: [0, 20],
  agreePct: [0, 0.5],
} as const;

export const DEFAULTS: Input = {
  view: 'waiting',
  busyPct: 70,
  servers: 1,
  serviceMs: 50,
  workers: 16,
  serialPct: 5,
  agreePct: 0.1,
};

export function normalize(input?: unknown): Input {
  const s = loose(input);
  const number = (key: Exclude<keyof Input, 'view' | 'servers' | 'workers'>): number =>
    clampNumber(s[key], LIMITS[key][0], LIMITS[key][1], DEFAULTS[key]);
  return {
    view: s.view === 'workers' ? 'workers' : 'waiting',
    busyPct: number('busyPct'),
    servers: clampInt(s.servers, LIMITS.servers[0], LIMITS.servers[1], DEFAULTS.servers),
    serviceMs: number('serviceMs'),
    workers: clampInt(s.workers, LIMITS.workers[0], LIMITS.workers[1], DEFAULTS.workers),
    serialPct: number('serialPct'),
    agreePct: number('agreePct'),
  };
}

/** The chance that a request finds every server busy (Erlang's C formula). `busy` is a share from 0 to below 1. */
export function chanceToWait(busy: number, servers: number): number {
  // Erlang's B formula, one server at a time, which stays exact for many servers.
  const offered = busy * servers;
  let blocked = 1;
  for (let k = 1; k <= servers; k++) blocked = (offered * blocked) / (k + offered * blocked);
  return blocked / (1 - busy * (1 - blocked));
}

/** Mean time in the system, as a multiple of the service time. For one server this is 1 / (1 - busy). */
export function responseFactor(busy: number, servers: number): number {
  return 1 + chanceToWait(busy, servers) / (servers * (1 - busy));
}

/** Throughput compared with one worker. `serial` and `agree` are shares, not percentages. */
export function speedup(workers: number, serial: number, agree: number): number {
  return workers / (1 + serial * (workers - 1) + agree * workers * (workers - 1));
}

/** The number of workers after which more of them make the system slower. */
export function bestWorkers(serial: number, agree: number): number {
  return agree === 0 ? Infinity : Math.sqrt((1 - serial) / agree);
}

export function simulate(input?: unknown) {
  const s = normalize(input);
  const busy = s.busyPct / 100;
  const serial = s.serialPct / 100;
  const agree = s.agreePct / 100;
  const factor = responseFactor(busy, s.servers);
  const responseMs = s.serviceMs * factor;
  const perSecond = (busy * s.servers * 1000) / s.serviceMs;
  return {
    input: s,
    perSecond,
    factor,
    responseMs,
    waitMs: responseMs - s.serviceMs,
    /** Little's law: requests present = arrivals per second × seconds that each one stays. */
    inSystem: (perSecond * responseMs) / 1000,
    speedup: speedup(s.workers, serial, agree),
    /** The same without the cost of agreement, which is Amdahl's law. */
    amdahl: speedup(s.workers, serial, 0),
    amdahlLimit: serial === 0 ? Infinity : 1 / serial,
    best: bestWorkers(serial, agree),
  };
}

export function summarize(r: Result): string {
  const s = r.input;
  if (s.view === 'waiting') {
    return `At ${s.busyPct}% busy, a request takes ${r.factor.toFixed(1)} times its own work: ${Math.round(r.responseMs)} ms on average, of which ${Math.round(r.waitMs)} ms is waiting.`;
  }
  const start = `${s.workers} ${s.workers === 1 ? 'worker does' : 'workers do'} the work of ${r.speedup.toFixed(1)}.`;
  if (r.best > LIMITS.workers[1]) return start;
  return `${start} The most you can get is ${speedup(Math.round(r.best), s.serialPct / 100, s.agreePct / 100).toFixed(1)}, with ${Math.round(r.best)} workers.`;
}
