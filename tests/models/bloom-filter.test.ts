import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/bloom-filter';

const near = (a: number, b: number, tolerance: number) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} is not near ${b}`);

it('never forgets a word that was added', () => {
  for (const bits of [16, 32, 96])
    for (const hashes of [1, 3, 6]) {
      const input = {bits, hashes, words: m.SAMPLES};
      for (const word of m.SAMPLES) assert.ok(m.ask(input, word).maybe);
    }
});

it('a zero bit proves that a word was never added', () => {
  const answers = m.SAMPLES.slice(3).map((word) => m.ask(m.DEFAULTS, word));
  const sure = answers.filter((answer) => !answer.maybe);
  assert.ok(sure.length > 0);
  for (const answer of sure) {
    assert.equal(m.fill(m.DEFAULTS)[answer.zero!], false);
    assert.ok(answer.positions.includes(answer.zero!));
    assert.equal(answer.added, false);
  }
});

it('an empty filter knows nothing, and each word sets at most one bit per hash function', () => {
  const empty = {...m.DEFAULTS, words: []};
  assert.ok(m.fill(empty).every((bit) => !bit));
  assert.equal(m.mistakes(empty), 0);
  const one = m.fill({...empty, words: ['ana']}).filter(Boolean).length;
  assert.ok(one >= 1 && one <= 3);
});

it('the formula gives the numbers in the lesson', () => {
  near(m.expectedRate(32, 3, 3), 0.0148, 0.0001); // (1 - e^(-9/32))^3 = 0.2452^3
  near(m.expectedRate(10, 7, 1), 0.0082, 0.0001); // 10 bits per word, 7 functions: under 1 percent
  assert.equal(m.expectedRate(32, 3, 0), 0);
});

it('about 0.69 functions per bit and word are best', () => {
  assert.equal(m.bestHashes(1000, 100), 7); // 10 x 0.693 = 6.9
  assert.equal(m.bestHashes(32, 32), 1);
  for (let hashes = 1; hashes < 15; hashes++)
    assert.ok(m.expectedRate(1000, 7, 100) <= m.expectedRate(1000, hashes, 100));
});

it('measured mistakes stay near the formula', () => {
  // One small filter can be lucky or unlucky, so compare the average over several.
  for (const [bits, hashes, count] of [
    [96, 3, 20],
    [64, 2, 15],
    [32, 3, 10],
  ] as const) {
    const groups = 40;
    let total = 0;
    for (let group = 0; group < groups; group++)
      total += m.mistakes({bits, hashes, words: Array.from({length: count}, (_, i) => `g${group}w${i}`)});
    near(total / groups / m.TRIES, m.expectedRate(bits, hashes, count), 0.03);
  }
});

it('adding cleans the word and ignores repeats', () => {
  assert.deepEqual(m.add(m.DEFAULTS, '  Ana ').words, m.DEFAULTS.words);
  assert.deepEqual(m.add(m.DEFAULTS, ' ').words, m.DEFAULTS.words);
  assert.deepEqual(m.add(m.DEFAULTS, 'Zoe').words, ['ana', 'ben', 'carla', 'zoe']);
});
