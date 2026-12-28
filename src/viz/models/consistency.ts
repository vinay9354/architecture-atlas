/**
 * One write to a leader with two followers that copy it later, and up to four reads under a chosen read policy.
 * It has no randomness. The arithmetic is the same as in version 1 of the site.
 */
import {bool, clampInt, clampNumber, copy, loose} from './numbers';

export type Node = 'L' | 'F1' | 'F2';
export type Policy = 'leader' | 'any' | 'ryw' | 'quorum';
export type Reader = 'writer' | 'other';

export interface Input {
  policy: Policy;
  reader: Reader;
  lagF1Ms: number;
  lagF2Ms: number;
  rttMs: number;
  r: number;
  w: number;
  partition: boolean;
  partitionAtMs: number;
  reads: {t: number; replica: Node}[];
}

export interface Read {
  letter: string;
  t: number;
  asked: Node;
  servedBy: string | null;
  readSet: Node[] | null;
  value: string | null;
  rtts: number;
  extraMs: number;
  status: '' | 'fresh' | 'stale' | 'in progress' | 'rejected';
  note: string;
  backwards?: boolean;
}

type Times = Record<Node, number>;
interface Counts {
  input: Input;
  applyTimes: Times;
  ackMs: number;
  acknowledged: boolean;
  writeLatencyMs: number | null;
  quorumOverlap: boolean;
  reads: Read[];
  fresh: number;
  stale: number;
  inProgress: number;
  rejected: number;
  backwards: number;
  maxExtraReadMs: number;
  minExtraReadMs: number;
}
export interface Result extends Counts {
  pacelc: {partition: string; normal: string};
  summary: string;
}

export const NODES: Node[] = ['L', 'F1', 'F2'];
export const NODE_NAMES: Record<Node, string> = {L: 'Leader', F1: 'Follower 1', F2: 'Follower 2'};
export const POLICIES: Policy[] = ['leader', 'any', 'ryw', 'quorum'];
export const POLICY_NAMES: Record<Policy, string> = {
  leader: 'Leader only',
  any: 'Any replica',
  ryw: 'Read-your-writes (session token)',
  quorum: 'Quorum (R and W)',
};
export const READERS: Reader[] = ['writer', 'other'];
export const OLD = '12 Nov';
export const NEW = '14 Nov';
export const N = 3;
export const MAX_READS = 4;
const LETTERS = ['A', 'B', 'C', 'D'];
export const LIMITS = {
  lagMs: [0, 5000],
  rttMs: [0, 500],
  readMs: [0, 5000],
  partitionAtMs: [0, 5000],
  rw: [1, 3],
} as const;

// Defaults: the consistency page's two asynchronous followers (50 ms and 500 ms lag), the
// 1-2 ms cross-zone round trip, and the delivery-date change from its Figure 1.
export const DEFAULTS: Input = {
  policy: 'any',
  reader: 'writer',
  lagF1Ms: 50,
  lagF2Ms: 500,
  rttMs: 2,
  r: 2,
  w: 2,
  partition: false,
  partitionAtMs: 0,
  reads: [
    {t: 30, replica: 'F1'},
    {t: 100, replica: 'F1'},
    {t: 300, replica: 'F2'},
    {t: 800, replica: 'F2'},
  ],
};

function withDefaults(over: Partial<Input>): Input {
  return {...copy(DEFAULTS), ...over};
}

export const PRESETS = [
  {
    id: 'any',
    label: 'Async followers, any replica',
    description:
      'Followers apply the write 50 ms and 500 ms after the leader; reads go wherever the load balancer sends them.',
    input: copy(DEFAULTS),
  },
  {
    id: 'ryw',
    label: 'Read-your-writes token',
    description:
      "The writer's session carries the write's log position; a replica that has not reached it forwards the read to the leader.",
    input: withDefaults({policy: 'ryw'}),
  },
  {
    id: 'quorum',
    label: 'Quorum W = 2, R = 2',
    description:
      'Leaderless style: the write counts once 2 of 3 nodes have it, and each read asks 2 nodes, so W + R = 4 > N = 3.',
    input: withDefaults({policy: 'quorum', r: 2, w: 2}),
  },
  {
    id: 'partition',
    label: 'Partition after the write',
    description:
      'Just after the leader commits, the client and Follower 1 are cut off from the leader and Follower 2. Switch policies to see who answers.',
    input: withDefaults({partition: true, partitionAtMs: 0}),
  },
];

export function normalize(input?: unknown): Input {
  const s = loose(input);
  const d = DEFAULTS;
  let readsIn: unknown[] = Array.isArray(s.reads) ? s.reads.slice(0, MAX_READS) : copy(d.reads);
  if (readsIn.length === 0) readsIn = [copy(d.reads[0])];
  const reads = readsIn.map((rd, i) => {
    const x = loose(rd);
    return {
      t: clampNumber(x.t, LIMITS.readMs[0], LIMITS.readMs[1], d.reads[i] ? d.reads[i].t : 0),
      replica: NODES.includes(x.replica as Node) ? (x.replica as Node) : 'F1',
    };
  });
  return {
    policy: POLICIES.includes(s.policy as Policy) ? (s.policy as Policy) : d.policy,
    reader: READERS.includes(s.reader as Reader) ? (s.reader as Reader) : d.reader,
    lagF1Ms: clampNumber(s.lagF1Ms, LIMITS.lagMs[0], LIMITS.lagMs[1], d.lagF1Ms),
    lagF2Ms: clampNumber(s.lagF2Ms, LIMITS.lagMs[0], LIMITS.lagMs[1], d.lagF2Ms),
    rttMs: clampNumber(s.rttMs, LIMITS.rttMs[0], LIMITS.rttMs[1], d.rttMs),
    r: clampInt(s.r, LIMITS.rw[0], LIMITS.rw[1], d.r),
    w: clampInt(s.w, LIMITS.rw[0], LIMITS.rw[1], d.w),
    partition: bool(s.partition, d.partition),
    partitionAtMs: clampNumber(s.partitionAtMs, LIMITS.partitionAtMs[0], LIMITS.partitionAtMs[1], d.partitionAtMs),
    reads,
  };
}

/**
 * When each node has applied the write (ms after the leader committed it at t = 0).
 * In a partition, Follower 1 (on the client's side) receives it only if it arrived first.
 */
export function applyTimes(s: Input): Times {
  const times = {L: 0, F1: s.lagF1Ms, F2: s.lagF2Ms};
  if (s.partition && times.F1 > s.partitionAtMs) times.F1 = Infinity;
  return times;
}

/** Time the write counts as acknowledged: at once on the leader (asynchronous replication),
    or when the W-th node has applied it (quorum mode). Infinity if it never is. */
export function ackTime(s: Input, times: Times): number {
  if (s.policy !== 'quorum') return 0;
  const sorted = NODES.map((n) => times[n]).sort((a, b) => a - b);
  return sorted[s.w - 1]!;
}

function reachable(s: Input, node: Node, t: number): boolean {
  return !s.partition || t < s.partitionAtMs || node === 'F1';
}

// Order used to pick the worst-case quorum read set: the nodes that applied the write last.
function worstFirst(times: Times): Node[] {
  return NODES.slice().sort((a, b) => {
    if (times[b] !== times[a]) return times[b] > times[a] ? 1 : -1;
    return NODES.indexOf(b) - NODES.indexOf(a);
  });
}

function evaluateRead(s: Input, times: Times, ack: number, rd: Input['reads'][number]): Read {
  const t = rd.t;
  const has = (node: Node) => times[node] <= t;
  const res: Read = {
    letter: '',
    extraMs: 0,
    t,
    asked: rd.replica,
    servedBy: null,
    readSet: null,
    value: null,
    rtts: 0,
    status: '',
    note: '',
  };
  const serveFrom = (node: Node) => {
    res.servedBy = node;
    res.value = has(node) ? NEW : OLD;
    res.rtts = node === 'F1' ? 0 : 1;
  };
  let target = rd.replica;
  if (!reachable(s, target, t)) {
    target = 'F1';
    res.note = NODE_NAMES[rd.replica] + ' is unreachable, so the read goes to Follower 1. ';
  }
  if (s.policy === 'leader') {
    res.note = '';
    if (!reachable(s, 'L', t)) {
      res.status = 'rejected';
      res.note =
        'The leader is unreachable; the read fails rather than risk a stale answer (consistency chosen over availability).';
      return res;
    }
    serveFrom('L');
  } else if (s.policy === 'any' || (s.policy === 'ryw' && s.reader === 'other')) {
    serveFrom(target);
    if (s.policy === 'ryw') res.note += 'This client holds no session token, so any replica may answer. ';
  } else if (s.policy === 'ryw') {
    if (has(target)) {
      serveFrom(target);
      res.note += NODE_NAMES[target] + " has reached the token's log position. ";
    } else if (reachable(s, 'L', t)) {
      serveFrom('L');
      res.rtts = 1;
      res.note += NODE_NAMES[target] + ' is behind the token, so the read is sent to the leader. ';
    } else {
      res.status = 'rejected';
      res.note +=
        'Follower 1 is behind the token and the leader is unreachable; the read fails rather than hide your write.';
      return res;
    }
  } else {
    // Quorum: R replies from reachable nodes; staleness shown for the worst-case read set.
    res.note = '';
    const reach = NODES.filter((n) => reachable(s, n, t));
    if (reach.length < s.r) {
      res.status = 'rejected';
      res.note =
        'Only ' +
        reach.length +
        ' node' +
        (reach.length === 1 ? ' is' : 's are') +
        ' reachable but R = ' +
        s.r +
        '; the read fails (consistency chosen over availability).';
      return res;
    }
    const set = worstFirst(times)
      .filter((n) => reach.includes(n))
      .slice(0, s.r);
    res.readSet = set;
    res.servedBy = set.join('+');
    res.value = set.some(has) ? NEW : OLD;
    res.rtts = s.r === 1 ? 0 : 1;
  }
  if (res.value === NEW) {
    res.status = 'fresh';
  } else if (t < ack) {
    res.status = 'in progress';
    res.note += Number.isFinite(ack)
      ? 'The write is not acknowledged until ' + ack + ' ms, so returning the old value is allowed. '
      : 'The write never reaches W nodes, so it is never acknowledged and the old value is allowed. ';
  } else {
    res.status = 'stale';
  }
  res.note = res.note.trim();
  return res;
}

export function compute(input?: unknown): Result {
  const s = normalize(input);
  const times = applyTimes(s);
  const ack = ackTime(s, times);
  const order = s.reads.map((rd, i) => i).sort((a, b) => s.reads[a]!.t - s.reads[b]!.t || a - b);
  const reads = s.reads.map((rd, i) => {
    const res = evaluateRead(s, times, ack, rd);
    res.letter = LETTERS[i]!;
    res.extraMs = res.rtts * s.rttMs;
    return res;
  });
  // Monotonic reads and read-your-writes, checked in time order for this client.
  let seenNew = false;
  order.forEach((i) => {
    const res = reads[i]!;
    if (res.value === NEW) seenNew = true;
    else if (res.value === OLD && seenNew) {
      res.backwards = true;
      res.note =
        (res.note ? res.note + ' ' : '') +
        'Went backwards: an earlier read already returned ' +
        NEW +
        ' (monotonic reads violated).';
    }
    if (res.status === 'stale' && s.reader === 'writer') {
      res.note =
        (res.note ? res.note + ' ' : '') + 'The writer does not see its own write (read-your-writes violated).';
    }
  });
  const count = (st: Read['status']) =>
    reads.filter((r) => {
      return r.status === st;
    }).length;
  const quorumOverlap = s.r + s.w > N;
  const writeMs = s.rttMs + (Number.isFinite(ack) ? ack : 0);
  const extras = reads.filter((r) => r.status !== 'rejected').map((r) => r.extraMs);
  const counts: Counts = {
    input: s,
    applyTimes: times,
    ackMs: ack,
    acknowledged: Number.isFinite(ack),
    writeLatencyMs: Number.isFinite(ack) ? writeMs : null,
    quorumOverlap,
    reads,
    fresh: count('fresh'),
    stale: count('stale'),
    inProgress: count('in progress'),
    rejected: count('rejected'),
    backwards: reads.filter((r) => r.backwards).length,
    maxExtraReadMs: extras.length ? Math.max.apply(null, extras) : 0,
    minExtraReadMs: extras.length ? Math.min.apply(null, extras) : 0,
  };
  return {...counts, pacelc: pacelc(s, counts), summary: summarize(counts)};
}

function pacelc(s: Input, r: Counts): Result['pacelc'] {
  let p;
  if (s.policy === 'leader') p = 'PC: the minority side refuses reads during a partition';
  else if (s.policy === 'any') p = 'PA: every reachable replica answers, possibly with stale data';
  else if (s.policy === 'ryw')
    p =
      s.reader === 'writer'
        ? 'PC for the writer (it refuses rather than hide your write), PA for everyone else'
        : 'PA: without a token this client is served like any replica';
  else
    p =
      s.r === 1
        ? 'PA for reads: one reachable node is enough to answer'
        : 'PC for reads: a minority side cannot gather R = ' + s.r + ' replies';
  let e;
  const rtt = s.rttMs;
  if (s.policy === 'leader') e = 'EC: every read pays a round trip to the leader (' + rtt + ' ms here)';
  else if (s.policy === 'any') e = 'EL: reads use the nearest replica (0 ms extra when it is local)';
  else if (s.policy === 'ryw')
    e = 'EL most of the time: only reads that find their replica behind pay the extra ' + rtt + ' ms to the leader';
  else
    e =
      (s.r > 1 || s.w > 1 ? 'EC: ' : 'EL: ') +
      'reads wait for ' +
      s.r +
      ' repl' +
      (s.r === 1 ? 'y' : 'ies') +
      ' (' +
      (s.r > 1 ? rtt : 0) +
      ' ms extra) and the write waits for ' +
      s.w +
      ' node' +
      (s.w === 1 ? '' : 's') +
      (r.acknowledged ? ' (acknowledged ' + r.writeLatencyMs + ' ms after it was sent)' : ' (never acknowledged)');
  return {partition: p, normal: e};
}

function summarize(r: Counts): string {
  const s = r.input;
  const parts = [
    POLICY_NAMES[s.policy] +
      (s.policy === 'quorum'
        ? ' (W = ' + s.w + ', R = ' + s.r + ', W + R ' + (r.quorumOverlap ? '> ' : '<= ') + N + ')'
        : '') +
      ':',
  ];
  parts.push(r.fresh + ' of ' + r.reads.length + ' reads fresh');
  const extra = [];
  if (r.stale) extra.push(r.stale + ' stale');
  if (r.inProgress) extra.push(r.inProgress + ' during the write (old value allowed)');
  if (r.rejected) extra.push(r.rejected + ' rejected');
  let text = parts.join(' ') + (extra.length ? ', ' + extra.join(', ') : '') + '.';
  if (r.backwards) text += ' ' + r.backwards + ' went backwards.';
  if (s.partition) text += ' Partition from ' + s.partitionAtMs + ' ms.';
  return text;
}
