/**
 * Splits an end-to-end latency target over the stages of a request, with an optional parallel fan-out and a retry.
 * It has no randomness. The arithmetic is the same as in version 1 of the site.
 */
import {clampInt, clampNumber, copy, loose} from './numbers';

export interface Input {
  percentile: number;
  targetMs: number;
  stages: {name: string; ms: number}[];
  roundTrips: number;
  rttMs: number;
  fanOut: {n: number; callMs: number; tailPct: number};
  retry: {enabled: boolean; stageIndex: number; timeoutMs: number; retries: number; backoffMs: number};
}
export interface Item {
  key: string;
  label: string;
  ms: number;
  kind: 'stage' | 'network' | 'fanout';
  sharePct: number;
}
export type Result = ReturnType<typeof compute>;

export const PERCENTILES = [90, 95, 99, 99.9];
export const MAX_STAGES = 8;
export const LIMITS = {
  targetMs: [1, 60000],
  stageMs: [0, 60000],
  roundTrips: [0, 50],
  rttMs: [0, 1000],
  fanN: [0, 1000],
  callMs: [0, 60000],
  tailPct: [0, 100],
  timeoutMs: [1, 60000],
  retries: [0, 5],
  backoffMs: [0, 60000],
} as const;

function cleanName(value: unknown, index: number): string {
  const s = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return s || 'Stage ' + (index + 1);
}

// Default: the AtlasMart Tracking API read on the cache-miss path, at p99, against NFR-3's
// 800 ms p99 target at the gateway, with the resilience page's single Event Store retry.
export const DEFAULTS: Input = {
  percentile: 99,
  targetMs: 800,
  stages: [
    {name: 'Gateway: TLS, routing, token check', ms: 15},
    {name: 'Tracking API own work', ms: 30},
    {name: 'Status Cache read', ms: 10},
    {name: 'Event Store read', ms: 200},
    {name: 'Serialize and return to gateway', ms: 10},
  ],
  roundTrips: 0,
  rttMs: 2,
  fanOut: {n: 0, callMs: 100, tailPct: 1},
  retry: {enabled: true, stageIndex: 3, timeoutMs: 250, retries: 1, backoffMs: 50},
};

export const PRESETS: {id: string; label: string; description: string; input: Input}[] = [
  {
    id: 'p99-retry',
    label: 'Tracking API at p99, one retry',
    description:
      'AtlasMart wants 99% of reads done in 800 ms. The Event Store is assumed to need 200 ms at p99, and a call that ' +
      'takes 250 ms is stopped and tried once more, after a wait of up to 50 ms.',
    input: DEFAULTS,
  },
  {
    id: 'p95-light',
    label: 'p95 budget at light load',
    description: 'A read that misses the cache, on a quiet system, against a target of 300 ms at p95.',
    input: {
      percentile: 95,
      targetMs: 300,
      stages: [
        {name: 'Gateway: TLS, routing, token check', ms: 15},
        {name: 'Tracking API own work', ms: 30},
        {name: 'Event Store read (cache miss)', ms: 40},
        {name: 'Serialize and return to gateway', ms: 10},
      ],
      roundTrips: 0,
      rttMs: 2,
      fanOut: {n: 0, callMs: 100, tailPct: 5},
      retry: {enabled: false, stageIndex: 2, timeoutMs: 250, retries: 1, backoffMs: 50},
    },
  },
  {
    id: 'p95-90pct',
    label: 'p95 budget at 90% utilization',
    description:
      'The same read on a busy system. Queueing makes the API and the database 1 / (1 − 0.9) = 10 times slower.',
    input: {
      percentile: 95,
      targetMs: 300,
      stages: [
        {name: 'Gateway: TLS, routing, token check', ms: 15},
        {name: 'Tracking API own work (x10 queueing)', ms: 300},
        {name: 'Event Store read (x10 queueing)', ms: 400},
        {name: 'Serialize and return to gateway', ms: 10},
      ],
      roundTrips: 0,
      rttMs: 2,
      fanOut: {n: 0, callMs: 100, tailPct: 5},
      retry: {enabled: false, stageIndex: 2, timeoutMs: 250, retries: 1, backoffMs: 50},
    },
  },
  {
    id: 'fan-out-8',
    label: 'Agent search: fan-out to 8 groups',
    description:
      'One search asks 8 groups of partitions at the same time, and each answers within 100 ms at p99. ' +
      'The 800 ms target is an assumption.',
    input: {
      percentile: 99,
      targetMs: 800,
      stages: [
        {name: 'Gateway: TLS, routing, token check', ms: 15},
        {name: 'Search API own work', ms: 30},
        {name: 'Merge results and return', ms: 10},
      ],
      roundTrips: 0,
      rttMs: 2,
      fanOut: {n: 8, callMs: 100, tailPct: 1},
      retry: {enabled: false, stageIndex: 1, timeoutMs: 250, retries: 1, backoffMs: 50},
    },
  },
];

export function normalize(input?: unknown): Input {
  const src = loose(input);
  const d = DEFAULTS;
  const pct = PERCENTILES.indexOf(Number(src.percentile)) >= 0 ? Number(src.percentile) : d.percentile;
  let stagesIn: unknown[] = Array.isArray(src.stages) ? src.stages.slice(0, MAX_STAGES) : copy(d.stages);
  if (stagesIn.length === 0) stagesIn = [{name: 'Stage 1', ms: 0}];
  const stages = stagesIn.map((s, i) => {
    const st = loose(s);
    return {name: cleanName(st.name, i), ms: clampNumber(st.ms, LIMITS.stageMs[0], LIMITS.stageMs[1], 0)};
  });
  const f = loose(src.fanOut);
  const r = loose(src.retry);
  return {
    percentile: pct,
    targetMs: clampNumber(src.targetMs, LIMITS.targetMs[0], LIMITS.targetMs[1], d.targetMs),
    stages,
    roundTrips: clampInt(src.roundTrips, LIMITS.roundTrips[0], LIMITS.roundTrips[1], d.roundTrips),
    rttMs: clampNumber(src.rttMs, LIMITS.rttMs[0], LIMITS.rttMs[1], d.rttMs),
    fanOut: {
      n: clampInt(f.n, LIMITS.fanN[0], LIMITS.fanN[1], d.fanOut.n),
      callMs: clampNumber(f.callMs, LIMITS.callMs[0], LIMITS.callMs[1], d.fanOut.callMs),
      tailPct: clampNumber(f.tailPct, LIMITS.tailPct[0], LIMITS.tailPct[1], d.fanOut.tailPct),
    },
    retry: {
      enabled: r.enabled === undefined ? d.retry.enabled : Boolean(r.enabled),
      stageIndex: clampInt(r.stageIndex, 0, stages.length - 1, Math.min(d.retry.stageIndex, stages.length - 1)),
      timeoutMs: clampNumber(r.timeoutMs, LIMITS.timeoutMs[0], LIMITS.timeoutMs[1], d.retry.timeoutMs),
      retries: clampInt(r.retries, LIMITS.retries[0], LIMITS.retries[1], d.retry.retries),
      backoffMs: clampNumber(r.backoffMs, LIMITS.backoffMs[0], LIMITS.backoffMs[1], d.retry.backoffMs),
    },
  };
}

/** Probability that at least one of n independent calls exceeds its latency value. */
export function fanOutTail(p: number, n: number): number {
  const pp = clampNumber(p, 0, 1, 0);
  const nn = clampInt(n, 0, LIMITS.fanN[1], 0);
  if (nn === 0) return 0;
  return 1 - Math.pow(1 - pp, nn);
}

/** Per-call tail probability needed so that n parallel calls together exceed it with probability p. */
export function perCallTailFor(p: number, n: number): number {
  const pp = clampNumber(p, 0, 1, 0);
  const nn = clampInt(n, 1, LIMITS.fanN[1], 1);
  return 1 - Math.pow(1 - pp, 1 / nn);
}

export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

export function fmtMs(x: number): string {
  return (Math.round(x * 10) / 10).toLocaleString('en-US') + ' ms';
}

export function fmtPct(x: number, digits = 1): string {
  return (x * 100).toFixed(digits) + '%';
}

export function pLabel(pct: number): string {
  return 'p' + String(pct);
}

export function compute(input?: unknown) {
  const s = normalize(input);
  const tailStage = (100 - s.percentile) / 100;
  const share = (ms: number) => (ms / s.targetMs) * 100;
  const items: Item[] = s.stages.map((st, i) => ({
    key: 'stage-' + i,
    label: st.name,
    ms: st.ms,
    kind: 'stage',
    sharePct: share(st.ms),
  }));
  const networkMs = s.roundTrips * s.rttMs;
  if (s.roundTrips > 0) {
    items.push({
      key: 'network',
      label: 'Network: ' + s.roundTrips + ' round trip' + (s.roundTrips === 1 ? '' : 's') + ' x ' + fmtMs(s.rttMs),
      ms: networkMs,
      kind: 'network',
      sharePct: share(networkMs),
    });
  }
  let tail = null;
  if (s.fanOut.n > 0) {
    const p = s.fanOut.tailPct / 100;
    const any = fanOutTail(p, s.fanOut.n);
    items.push({
      key: 'fanout',
      label: 'Parallel fan-out to ' + s.fanOut.n + ' backend' + (s.fanOut.n === 1 ? '' : 's'),
      ms: s.fanOut.callMs,
      kind: 'fanout',
      sharePct: share(s.fanOut.callMs),
    });
    tail = {
      n: s.fanOut.n,
      p,
      callMs: s.fanOut.callMs,
      probAnySlow: any,
      probAllFast: 1 - any,
      perCallTailNeeded: perCallTailFor(p, s.fanOut.n),
    };
  }
  const totalMs = items.reduce((a, it) => a + it.ms, 0);
  const headroomMs = s.targetMs - totalMs;

  // Union bound: the summed budget is exceeded only if at least one part exceeds its own value,
  // so at most (sum of the parts' tail probabilities) of requests exceed it, whatever the
  // dependence between stages. Network round trips are treated as fixed (no tail).
  const unionBound = Math.min(1, s.stages.length * tailStage + (tail ? tail.probAnySlow : 0));

  let retry = null;
  if (s.retry.enabled) {
    const st = s.stages[s.retry.stageIndex]!;
    const othersMs = totalMs - st.ms;
    const attempts = s.retry.retries + 1;
    const worstMs = othersMs + attempts * s.retry.timeoutMs + s.retry.retries * s.retry.backoffMs;
    const remainingAfterFirstMs = s.targetMs - othersMs - s.retry.timeoutMs;
    const perRetryMs = s.retry.timeoutMs + s.retry.backoffMs;
    const maxRetriesThatFit = remainingAfterFirstMs < 0 ? 0 : Math.floor(remainingAfterFirstMs / perRetryMs + 1e-9);
    retry = {
      stageIndex: s.retry.stageIndex,
      stageName: st.name,
      stageMs: st.ms,
      timeoutMs: s.retry.timeoutMs,
      retries: s.retry.retries,
      backoffMs: s.retry.backoffMs,
      attempts,
      worstMs,
      worstHeadroomMs: s.targetMs - worstMs,
      fits: worstMs <= s.targetMs,
      firstAttemptFits: othersMs + s.retry.timeoutMs <= s.targetMs,
      remainingAfterFirstMs,
      neededPerRetryMs: perRetryMs,
      maxRetriesThatFit,
      timeoutBelowStage: s.retry.timeoutMs < st.ms,
    };
  }

  const met = headroomMs >= 0;
  const parts = [];
  if (met) {
    parts.push(
      'Budget met: the path uses ' +
        fmtMs(totalMs) +
        ' of the ' +
        fmtMs(s.targetMs) +
        ' ' +
        pLabel(s.percentile) +
        ' target, leaving ' +
        fmtMs(headroomMs) +
        ' (' +
        fmtPct(headroomMs / s.targetMs, 0) +
        ') headroom.',
    );
  } else {
    parts.push(
      'Budget missed: the path needs ' +
        fmtMs(totalMs) +
        ' against the ' +
        fmtMs(s.targetMs) +
        ' ' +
        pLabel(s.percentile) +
        ' target, over by ' +
        fmtMs(-headroomMs) +
        '.',
    );
  }
  if (tail) {
    parts.push('Fan-out: ' + fmtPct(tail.probAnySlow) + ' of requests wait for at least one slow backend.');
  }
  if (retry) {
    parts.push(
      retry.fits
        ? 'Worst case with ' +
            retry.retries +
            ' retr' +
            (retry.retries === 1 ? 'y' : 'ies') +
            ' is ' +
            fmtMs(retry.worstMs) +
            ', inside the target.'
        : 'Worst case with ' +
            retry.retries +
            ' retr' +
            (retry.retries === 1 ? 'y' : 'ies') +
            ' is ' +
            fmtMs(retry.worstMs) +
            ', over the target by ' +
            fmtMs(-retry.worstHeadroomMs) +
            '.',
    );
  }

  return {
    input: s,
    items,
    networkMs,
    totalMs,
    targetMs: s.targetMs,
    headroomMs,
    met,
    tailPerStage: tailStage,
    unionBound,
    tail,
    retry,
    summary: parts.join(' '),
  };
}
