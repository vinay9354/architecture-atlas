import assert from 'node:assert/strict';
import {it} from 'vitest';
import * as m from '../../src/viz/models/partition-choice';

type Step = (state: m.State) => m.State;
const run = (mode: m.Mode, ...steps: Step[]): m.State => steps.reduce((state, step) => step(state), m.start(mode));
const readOn =
  (side: m.Side): Step =>
  (state) =>
    m.read(state, side);
const writeOn =
  (side: m.Side): Step =>
  (state) =>
    m.write(state, side);

it('without a split, both choices behave the same', () => {
  for (const mode of ['refuse', 'answer'] as const) {
    const state = run(mode, writeOn('right'), readOn('left'));
    assert.deepEqual(state.value, {left: '22:00', right: '22:00'});
    assert.deepEqual([state.saved, state.errors, state.stale, state.lost], [1, 0, 0, 0]);
  }
});

it('refuse: the side with one copy gives errors, and no read is ever old', () => {
  const state = run('refuse', m.split, writeOn('left'), writeOn('right'), readOn('right'), readOn('left'));
  assert.deepEqual(state.value, {left: '20:00', right: '18:00'});
  assert.deepEqual([state.saved, state.errors, state.stale], [1, 2, 0]);
});

it('refuse: healing copies the value, and there is nothing to settle', () => {
  const state = run('refuse', m.split, writeOn('left'), writeOn('right'), m.heal);
  assert.equal(state.conflict, false);
  assert.deepEqual(state.value, {left: '20:00', right: '20:00'});
  assert.equal(state.lost, 0);
});

it('answer: a read on the other side misses a confirmed write', () => {
  const state = run('answer', m.split, writeOn('left'), readOn('right'));
  assert.deepEqual([state.errors, state.stale], [0, 1]);
  assert.equal(state.events[0]!.text, 'Right: read returns 18:00, but 20:00 was saved on the other side.');
});

it('answer: one write heals by itself, on either side', () => {
  for (const side of m.SIDES) {
    const state = run('answer', m.split, writeOn(side), m.heal);
    assert.equal(state.conflict, false);
    assert.deepEqual(state.value, {left: m.NEW[side], right: m.NEW[side]});
  }
});

it('answer: two writes make a conflict, and settling it loses one', () => {
  const conflict = run('answer', m.split, writeOn('left'), writeOn('right'), writeOn('right'), m.heal);
  assert.equal(conflict.conflict, true);
  assert.deepEqual(conflict.value, {left: '20:00', right: '22:00'});
  assert.equal(m.read(conflict, 'left'), conflict); // nothing happens until it is settled
  assert.equal(m.split(conflict), conflict);
  const settled = m.settle(conflict, 'left');
  assert.deepEqual(settled.value, {left: '20:00', right: '20:00'});
  assert.deepEqual([settled.lost, settled.conflict], [1, false]);
  assert.equal(m.read(settled, 'right').stale, 0);
});

it('a second split starts clean', () => {
  const state = run('answer', m.split, writeOn('left'), m.heal, m.split, writeOn('right'), m.heal);
  assert.equal(state.conflict, false);
  assert.equal(state.value.left, '22:00');
});

it('healing without a write changes nothing, and steps out of order are ignored', () => {
  assert.deepEqual(run('answer', m.split, m.heal).value, {left: '18:00', right: '18:00'});
  const state = m.start();
  assert.equal(m.heal(state), state);
  assert.equal(m.settle(state, 'left'), state);
});

it('the summary names the situation', () => {
  assert.match(m.summarize(run('refuse', m.split)), /Only the left side has a majority/);
  assert.match(m.summarize(run('answer', m.split)), /Both sides still answer/);
  assert.match(m.summarize(run('answer', m.split, writeOn('left'), writeOn('right'))), /different value/);
});
