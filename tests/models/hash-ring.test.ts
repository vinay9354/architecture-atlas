import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/hash-ring';

const four = (points: number): m.Input => ({...m.START, points});
const keysOf = (result: m.Result): Record<string, number> =>
  Object.fromEntries(result.load.map(({server, keys}) => [server, keys]));

it('a key belongs to the first point at or after it, and the ring wraps around', () => {
  const ring = [
    {at: 10, server: 'A'},
    {at: 50, server: 'B'},
    {at: 90, server: 'C'},
  ];
  assert.deepEqual(
    [0, 10, 11, 50, 51, 90, 91].map((h) => m.ringOwner(ring, h)),
    ['A', 'A', 'B', 'B', 'C', 'C', 'A'],
  );
});

it('a new point takes over only the part just before it', () => {
  const before = [
    {at: 10, server: 'A'},
    {at: 50, server: 'B'},
    {at: 90, server: 'C'},
  ];
  const after = [...before, {at: 30, server: 'D'}].sort((a, b) => a.at - b.at);
  assert.deepEqual(m.movedArcs(before, after), [[10, 30]]);
  assert.deepEqual(m.movedArcs(after, before), [[10, 30]]);
  const first = [{at: 5, server: 'D'}, ...before];
  assert.deepEqual(m.movedArcs(before, first), [[90, 5]]); // across zero
});

it('hash modulo N keeps 1 in N + 1 keys when a server joins', () => {
  // From 4 to 5 servers, h mod 4 = h mod 5 only for 0, 1, 2 and 3 of every 20 values.
  const servers = ['A', 'B', 'C', 'D'];
  const more = [...servers, 'E'];
  const stay = Array.from({length: 20}, (_, h) => h).filter(
    (h) => m.moduloOwner(servers, h) === m.moduloOwner(more, h),
  );
  assert.deepEqual(stay, [0, 1, 2, 3]);
  for (let input = m.START; input.after.length < 8; input = m.addServer(input)) {
    const next = m.addServer(input);
    const n = input.after.length;
    const {movedModulo} = m.compare(next);
    assert.ok(Math.abs(movedModulo / m.KEYS - n / (n + 1)) < 0.015, `${n} servers: ${movedModulo}`);
  }
});

it('on the ring, every key that moves goes to the new server', () => {
  for (const points of m.POINTS) {
    const start = four(points);
    const added = m.addServer(start);
    const result = m.compare(added);
    assert.equal(result.joined, 'E');
    assert.equal(result.moved, keysOf(result).E);
    for (const server of start.after) {
      assert.ok(keysOf(result)[server]! <= keysOf(m.compare(start))[server]!);
    }
  }
});

it('on the ring, only the keys of a removed server move', () => {
  for (const points of m.POINTS) {
    const start = four(points);
    for (const server of start.after) {
      const result = m.compare(m.removeServer(start, server));
      assert.equal(result.left, server);
      assert.equal(result.moved, keysOf(m.compare(start))[server]);
    }
  }
});

it('a server that leaves and comes back gets the same keys again', () => {
  const start = four(100);
  const back = m.addServer(m.removeServer(start, 'B'));
  assert.deepEqual([...back.after].sort(), start.after);
  assert.deepEqual(keysOf(m.compare(back)), keysOf(m.compare(start)));
});

it('more points spread the load more evenly', () => {
  const worst = m.POINTS.map((points) => {
    let input = four(points);
    while (input.after.length < 8) input = m.addServer(input);
    const result = m.compare(input);
    return result.busiest / result.fairShare;
  });
  assert.deepEqual(
    worst.map((w) => w.toFixed(2)),
    ['2.44', '1.31', '1.15', '1.04'],
  );
});

it('the numbers in the lesson', () => {
  const one = m.compare(four(1));
  assert.deepEqual(keysOf(one), {A: 2000, B: 2386, C: 3696, D: 1918});
  const added = m.compare(m.addServer(four(1)));
  assert.equal(added.moved, 3052);
  assert.equal(added.movedModulo, 7955);
  assert.equal(keysOf(added).C, 644);
  assert.equal(m.summarize(added), 'Server E joined. 31% of the keys moved on the ring, and 80% with hash modulo N.');
  assert.deepEqual(keysOf(m.compare(m.removeServer(four(1), 'C'))), {A: 2000, B: 6082, D: 1918});
  const hundred = m.compare(m.addServer(four(100)));
  assert.equal(hundred.moved, 2029);
  assert.deepEqual(keysOf(m.compare(m.removeServer(four(100), 'C'))), {A: 3992, B: 2903, D: 3105});
});

it('every key has one owner, and the limits hold', () => {
  let input = four(10);
  for (let i = 0; i < 10; i++) input = m.addServer(input);
  assert.equal(input.after.length, m.NAMES.length);
  assert.equal(
    m.compare(input).load.reduce((sum, {keys}) => sum + keys, 0),
    m.KEYS,
  );
  for (const name of m.NAMES) input = m.removeServer(input, name);
  assert.equal(input.after.length, m.MIN_SERVERS);
  assert.equal(m.removeServer(input, 'Z'), input);
});

it('nothing moves before the first change', () => {
  const result = m.compare(m.START);
  assert.deepEqual([result.moved, result.movedModulo, result.needed, result.arcs.length], [0, 0, 0, 0]);
  assert.equal(m.summarize(result), 'Nothing has changed yet. Add or remove a server.');
});
