import {describe, expect, it} from 'vitest';
import {
  clientWrite,
  createCluster,
  currentLeader,
  majority,
  setGroups,
  setUp,
  step,
  stepToNextEvent,
  type LogEntry,
  type RaftState,
} from '../src/viz/models/raft';
import {nextRandom} from '../src/viz/models/random';

const run = (state: RaftState, ticks: number): RaftState => {
  let s = state;
  for (let i = 0; i < ticks; i += 1) s = step(s);
  return s;
};
const elect = (size = 5, seed = 7): RaftState => {
  const s = run(createCluster(size, seed), 200);
  expect(currentLeader(s)).toBeDefined();
  return s;
};
const committed = (s: RaftState, id: number): string[] =>
  s.servers[id]!.log.slice(0, s.servers[id]!.commitIndex).map((e) => e.command);

describe('majority', () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 2],
    [4, 3],
    [5, 3],
    [6, 4],
    [7, 4],
  ])('of %i is %i', (size, needed) => {
    expect(majority(size)).toBe(needed);
  });
});

describe('normal operation', () => {
  it('elects one leader and keeps it while heartbeats arrive', () => {
    const s = elect();
    const leader = currentLeader(s)!;
    const later = run(s, 1000);
    expect(currentLeader(later)!.id).toBe(leader.id);
    expect(currentLeader(later)!.term).toBe(leader.term);
  });

  it('commits a write everywhere', () => {
    let s = elect();
    s = run(clientWrite(s, currentLeader(s)!.id, 'x=1'), 60);
    for (const server of s.servers) expect(committed(s, server.id)).toEqual(['x=1']);
  });

  it('refuses a write on a follower', () => {
    const s = elect();
    const follower = s.servers.find((x) => x.role === 'follower')!;
    const after = clientWrite(s, follower.id, 'x=1');
    expect(after.events.at(-1)!.kind).toBe('refused');
    expect(after.servers.every((x) => x.log.length === 0)).toBe(true);
  });

  it('gives the same result for the same seed', () => {
    expect(run(createCluster(5, 3), 500)).toEqual(run(createCluster(5, 3), 500));
  });

  it('does not change the state it is given', () => {
    let s = elect();
    s = clientWrite(s, currentLeader(s)!.id, 'x=1');
    const frozen = structuredClone(s);
    run(s, 50);
    setUp(s, 0, false);
    clientWrite(s, currentLeader(s)!.id, 'x=2');
    expect(s).toEqual(frozen);
  });

  it('stops at the next event', () => {
    const s = stepToNextEvent(createCluster(5));
    expect(s.events).toHaveLength(1);
    expect(s.events[0]!.kind).toBe('election');
  });
});

describe('failures', () => {
  it('replaces a crashed leader and keeps committed data', () => {
    let s = elect();
    const old = currentLeader(s)!;
    s = run(clientWrite(s, old.id, 'x=1'), 60);
    s = run(setUp(s, old.id, false), 400);
    const leader = currentLeader(s)!;
    expect(leader.id).not.toBe(old.id);
    expect(leader.term).toBeGreaterThan(old.term);
    expect(leader.log.map((e) => e.command)).toContain('x=1');
  });

  it('cannot commit without a majority, and recovers when servers return', () => {
    let s = elect();
    const leader = currentLeader(s)!.id;
    const down = s.servers
      .filter((x) => x.id !== leader)
      .slice(0, 3)
      .map((x) => x.id);
    for (const id of down) s = setUp(s, id, false);
    s = run(clientWrite(s, leader, 'x=1'), 500);
    expect(committed(s, leader)).toEqual([]);
    for (const id of down) s = setUp(s, id, true);
    s = run(s, 600);
    s = run(clientWrite(s, currentLeader(s)!.id, 'x=2'), 100);
    for (const server of s.servers) expect(committed(s, server.id)).toEqual(['x=1', 'x=2']);
  });

  it('never commits a write accepted by an isolated old leader', () => {
    let s = elect();
    const old = currentLeader(s)!.id;
    const friend = (old + 1) % 5;
    s = setGroups(
      s,
      s.servers.map((x) => (x.id === old || x.id === friend ? 1 : 0)),
    );
    s = run(clientWrite(s, old, 'lost'), 400);
    expect(s.servers[old]!.role).toBe('leader'); // it cannot know it was replaced
    expect(committed(s, old)).toEqual([]);
    const next = currentLeader(s)!;
    expect(next.id).not.toBe(old);
    s = run(clientWrite(s, next.id, 'kept'), 60);
    s = run(setGroups(s, [0, 0, 0, 0, 0]), 300);
    for (const server of s.servers) expect(committed(s, server.id)).toEqual(['kept']);
    expect(s.events.some((e) => e.kind === 'overwrite')).toBe(true);
  });

  it('does not commit an old-term entry by counting copies (paper, figure 8)', () => {
    let s = elect(3);
    const leader = currentLeader(s)!;
    // An entry from an earlier term already sits on every server, but was never committed.
    for (const server of s.servers) server.log = [{term: leader.term - 1, command: 'old'}];
    leader.nextIndex = [2, 2, 2];
    leader.matchIndex = leader.matchIndex.map((_, id) => (id === leader.id ? 1 : 0));
    s = run(s, 200);
    expect(currentLeader(s)!.commitIndex).toBe(0);
    s = run(clientWrite(s, currentLeader(s)!.id, 'new'), 60);
    expect(committed(s, currentLeader(s)!.id)).toEqual(['old', 'new']);
  });
});

/** Docs: consensus-with-raft.mdx, “Try to break it”. Experiments 1 to 3 are covered above. */
describe('experiment 4 in the lesson', () => {
  it.each([
    [3, 1, true],
    [4, 1, true],
    [4, 2, false],
    [5, 2, true],
    [5, 3, false],
  ])('%i servers with %i crashed can commit: %s', (size, crashes, works) => {
    let s = elect(size);
    const followers = s.servers.filter((x) => x.role === 'follower').slice(0, crashes);
    for (const {id} of followers) s = setUp(s, id, false);
    const leader = currentLeader(s)!.id;
    s = run(clientWrite(s, leader, 'x=1'), 100);
    expect(committed(s, leader)).toEqual(works ? ['x=1'] : []);
  });
});

/**
 * The five guarantees in figure 3 of the paper, checked after every tick of random runs with
 * crashes, restarts, partitions and writes.
 */
describe('safety guarantees hold under random faults', () => {
  const same = (a: LogEntry | undefined, b: LogEntry | undefined): boolean =>
    a !== undefined && b !== undefined && a.term === b.term && a.command === b.command;
  const must = (condition: boolean, rule: string, seed: number, tick: number): void => {
    if (!condition) throw new Error(`${rule} broken (seed ${seed}, tick ${tick})`);
  };

  it.each([3, 4, 5])(
    'with %i servers',
    (size) => {
      let commits = 0;
      let elections = 0;
      let overwrites = 0;
      for (let seed = 1; seed <= 150; seed += 1) {
        let random = seed * 7919;
        const pick = (n: number): number => {
          const r = nextRandom(random);
          random = r.state;
          return Math.floor(r.value * n);
        };
        let s = createCluster(size, seed);
        const leaderOfTerm = new Map<number, number>();
        const everCommitted: LogEntry[] = [];
        let writes = 0;

        for (let tick = 0; tick < 1500; tick += 1) {
          const before = s;
          s = step(s);
          if (pick(12) === 0) {
            const action = pick(12);
            const leaders = s.servers.filter((x) => x.up && x.role === 'leader');
            if (action <= 4 && leaders.length) s = clientWrite(s, leaders[pick(leaders.length)]!.id, `w${++writes}`);
            else if (action === 5 && leaders.length) s = setUp(s, leaders[0]!.id, false);
            else if (action === 6)
              s = setGroups(
                s,
                s.servers.map(() => pick(2)),
              );
            else if (action <= 8)
              s = setGroups(
                s,
                s.servers.map(() => 0),
              );
            else for (const down of s.servers.filter((x) => !x.up)) s = setUp(s, down.id, true);
          }
          const check = (condition: boolean, rule: string): void => must(condition, rule, seed, tick);
          overwrites += s.events.filter((e) => e.tick === s.tick && e.kind === 'overwrite').length;

          for (const server of s.servers) {
            if (server.role === 'leader') {
              const known = leaderOfTerm.get(server.term);
              if (known === undefined) {
                leaderOfTerm.set(server.term, server.id);
                elections += 1;
                everCommitted.forEach((entry, i) => check(same(server.log[i], entry), 'Leader completeness'));
              } else check(known === server.id, 'Election safety');
              const was = before.servers[server.id]!;
              if (was.role === 'leader' && was.term === server.term) {
                was.log.forEach((entry, i) => check(same(server.log[i], entry), 'Leader append-only'));
              }
            }
            for (let i = 0; i < server.commitIndex; i += 1) {
              if (everCommitted[i]) check(same(server.log[i], everCommitted[i]), 'State machine safety');
              else {
                everCommitted[i] = server.log[i]!;
                commits += 1;
              }
            }
          }
          for (const a of s.servers) {
            for (const b of s.servers.slice(a.id + 1)) {
              let i = Math.min(a.log.length, b.log.length) - 1;
              while (i >= 0 && a.log[i]!.term !== b.log[i]!.term) i -= 1;
              for (; i >= 0; i -= 1) check(same(a.log[i], b.log[i]), 'Log matching');
            }
          }
        }
      }
      // The runs must actually exercise the protocol, or the checks above prove nothing.
      expect(elections).toBeGreaterThan(500);
      expect(commits).toBeGreaterThan(500);
      expect(overwrites).toBeGreaterThan(20);
    },
    60_000,
  );
});
