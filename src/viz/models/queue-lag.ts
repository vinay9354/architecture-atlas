/**
 * A queue with a steady flow of messages, one burst, a fixed number of consumers, and some messages that can never be
 * processed. Amounts flow in steps of one second and there is no randomness, so every result can be checked by hand.
 */
import {clampInt, clampNumber, copy, loose} from './numbers';

export interface Input {
  /** Messages that arrive every second, apart from the burst. */
  arrivalsPerS: number;
  /** Extra messages that arrive during the burst. */
  burst: number;
  burstS: number;
  consumers: number;
  /** Time that one consumer needs for one attempt. */
  msPerMessage: number;
  /** Share of the messages, in percent, that fail on every attempt. */
  failPct: number;
  /** Attempts before a message goes to the dead letter queue. 0 means: keep trying forever. */
  maxAttempts: number;
}
/** Messages that joined the queue in the same second. `broken[k]` have already failed k times. */
interface Cohort {
  at: number;
  good: number;
  broken: number[];
}
export type Outcome = 'no-lag' | 'caught-up' | 'later' | 'never';
export type Result = ReturnType<typeof simulate>;

export const DURATION_S = 1800;
export const BURST_START_S = 120;
export const RETRY_DELAY_S = 30;
export const BUCKET_S = 30;
export const ATTEMPTS = [1, 3, 5, 10, 0];
export const LIMITS = {
  arrivalsPerS: [0, 200],
  burst: [0, 50000],
  burstS: [10, 600],
  consumers: [1, 50],
  msPerMessage: [10, 5000],
  failPct: [0, 50],
} as const;

export const DEFAULTS: Input = {
  arrivalsPerS: 20,
  burst: 6000,
  burstS: 120,
  consumers: 6,
  msPerMessage: 200,
  failPct: 0,
  maxAttempts: 5,
};

export const PRESETS: {id: string; label: string; description: string; input: Input}[] = [
  {
    id: 'burst',
    label: 'A burst',
    description: '20 photos per second, 6 consumers, and 6,000 extra photos within 2 minutes.',
    input: DEFAULTS,
  },
  {
    id: 'one-less',
    label: 'One consumer less',
    description: 'The same burst with 5 consumers instead of 6.',
    input: {...copy(DEFAULTS), consumers: 5},
  },
  {
    id: 'broken',
    label: 'Broken messages, 5 attempts',
    description: 'The same burst, but 10% of the photos are damaged. Each is tried 5 times, then set aside.',
    input: {...copy(DEFAULTS), failPct: 10},
  },
  {
    id: 'no-limit',
    label: 'Broken messages, no limit',
    description: 'No burst at all. Only 2% of the photos are damaged, but they are tried again forever.',
    input: {...copy(DEFAULTS), burst: 0, failPct: 2, maxAttempts: 0},
  },
];

export function normalize(input?: unknown): Input {
  const s = loose(input);
  const d = DEFAULTS;
  const within = (key: keyof typeof LIMITS) => clampNumber(s[key], LIMITS[key][0], LIMITS[key][1], d[key]);
  return {
    arrivalsPerS: within('arrivalsPerS'),
    burst: Math.round(within('burst')),
    burstS: Math.round(within('burstS')),
    consumers: Math.round(within('consumers')),
    msPerMessage: within('msPerMessage'),
    failPct: within('failPct'),
    maxAttempts: clampInt(s.maxAttempts, 0, 10, d.maxAttempts),
  };
}

/** The sums a reader can do on paper. */
export function arithmetic(input: Input) {
  const {arrivalsPerS, burst, consumers, msPerMessage, failPct, maxAttempts} = input;
  const capacityPerS = (consumers * 1000) / msPerMessage;
  const endless = maxAttempts === 0 && failPct > 0;
  /** Average attempts per message: one for a good one, `maxAttempts` for a broken one. */
  const attemptsEach = 1 + (failPct / 100) * (Math.max(1, maxAttempts) - 1);
  const loadPerS = arrivalsPerS * attemptsEach;
  const sparePerS = capacityPerS - loadPerS;
  /** From the start of the burst until the queue is empty. Undefined if that never happens. */
  const catchUpS = endless || sparePerS <= 0 ? undefined : (burst * attemptsEach) / sparePerS;
  return {capacityPerS, endless, attemptsEach, loadPerS, sparePerS, catchUpS};
}

const sizeOf = (cohort: Cohort): number => cohort.broken.reduce((sum, n) => sum + n, cohort.good);

export function simulate(raw?: unknown) {
  const input = normalize(raw);
  const {arrivalsPerS, burst, burstS, maxAttempts} = input;
  const sums = arithmetic(input);
  const share = input.failPct / 100;

  const queue: Cohort[] = [];
  /** Failed messages that wait for their next attempt, by the second in which they return. */
  const waiting = new Map<number, number[]>();
  let arrived = 0;
  let done = 0;
  let deadLetters = 0;
  let attempts = 0;
  let failedAttempts = 0;
  let peakLag = 0;
  /** The end of the second in which the queue became empty for good. */
  let emptyAtS = 0;
  let firstLagS: number | undefined;
  let lag = 0;
  const buckets: number[] = Array.from({length: DURATION_S / BUCKET_S}, () => 0);

  for (let t = 0; t < DURATION_S; t++) {
    const inBurst = t >= BURST_START_S && t < BURST_START_S + burstS;
    const fresh = arrivalsPerS + (inBurst ? burst / burstS : 0);
    arrived += fresh;
    const broken = [...(waiting.get(t) ?? [])];
    waiting.delete(t);
    broken[0] = (broken[0] ?? 0) + fresh * share;
    queue.push({at: t, good: fresh * (1 - share), broken: Array.from(broken, (n) => n ?? 0)});

    let budget = sums.capacityPerS;
    while (queue.length > 0 && budget > 0) {
      const head = queue[0]!;
      const size = sizeOf(head);
      const part = size > budget ? budget / size : 1;
      done += head.good * part;
      head.good *= 1 - part;
      head.broken.forEach((n, failures) => {
        const tried = n * part;
        head.broken[failures] = n - tried;
        failedAttempts += tried;
        if (maxAttempts > 0 && failures + 1 >= maxAttempts) {
          deadLetters += tried;
        } else if (tried > 0) {
          const back = waiting.get(t + RETRY_DELAY_S) ?? [];
          const next = maxAttempts > 0 ? failures + 1 : 0;
          back[next] = (back[next] ?? 0) + tried;
          waiting.set(t + RETRY_DELAY_S, back);
        }
      });
      attempts += size * part;
      budget -= size * part;
      if (part < 1) break;
      queue.shift();
    }

    lag = queue.reduce((sum, cohort) => sum + sizeOf(cohort), 0);
    if (lag >= 1) {
      emptyAtS = t + 2;
      firstLagS ??= t;
    }
    peakLag = Math.max(peakLag, lag);
    const bucket = Math.floor(t / BUCKET_S);
    buckets[bucket] = Math.max(buckets[bucket]!, lag);
  }

  const retrying = [...waiting.values()].flat().reduce((sum, n) => sum + (n ?? 0), 0);
  const outcome: Outcome =
    peakLag < 1 ? 'no-lag' : lag < 1 ? 'caught-up' : sums.catchUpS === undefined ? 'never' : 'later';
  return {
    input,
    ...sums,
    arrived,
    done,
    deadLetters,
    retrying,
    lag,
    peakLag,
    /** How long a message waits that joins at the peak: everything in front of it goes first. */
    peakWaitS: peakLag / sums.capacityPerS,
    firstLagS,
    /** Seconds from the start of the burst until the queue was empty for good, in this run. */
    measuredCatchUpS: outcome === 'caught-up' ? emptyAtS - BURST_START_S : undefined,
    failedShare: attempts > 0 ? failedAttempts / attempts : 0,
    outcome,
    buckets,
  };
}

export const num = (x: number, digits = 0): string => x.toLocaleString('en-US', {maximumFractionDigits: digits});

export function duration(seconds: number): string {
  if (seconds < 120) return `${num(seconds)} s`;
  if (seconds < 7200) return `${num(seconds / 60, 1)} minutes`;
  return `${num(seconds / 3600, 1)} hours`;
}

export function summarize(r: Result): string {
  const waiting = `After 30 minutes ${num(r.lag)} messages wait`;
  switch (r.outcome) {
    case 'no-lag':
      return 'The consumers keep up all the time, so there is no lag.';
    case 'caught-up':
      return `The lag peaks at ${num(r.peakLag)} messages and is gone ${duration(r.measuredCatchUpS!)} after the burst began.`;
    case 'later':
      return `${waiting}. The lag will be gone about ${duration(r.catchUpS!)} after the burst began.`;
    case 'never':
      return `The consumers cannot catch up. ${waiting}${r.endless || r.sparePerS < 0 ? ', and more join every second' : ', and the number stays the same'}.`;
  }
}
