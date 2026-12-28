/**
 * One value, three copies: two on the left side of the network and one on the right. The reader splits the network and
 * chooses what a side does when it cannot reach a majority: refuse, or answer from its own copy.
 */
export type Side = 'left' | 'right';
export type Mode = 'refuse' | 'answer';
export type Outcome = 'ok' | 'stale' | 'error';

export const SIDES: Side[] = ['left', 'right'];
export const COPIES: Record<Side, number> = {left: 2, right: 1};
export const MODE_NAMES: Record<Mode, string> = {
  refuse: 'Refuse, unless it reaches a majority',
  answer: 'Always answer from its own copy',
};
/** The value is a shop's closing time. Each side always writes the same new time. */
export const FIRST = '18:00';
export const NEW: Record<Side, string> = {left: '20:00', right: '22:00'};

export interface Event {
  id: number;
  outcome: Outcome;
  text: string;
}
export interface State {
  mode: Mode;
  split: boolean;
  value: Record<Side, string>;
  /** The sides that saved a write since the network split. */
  wrote: Side[];
  /** The last value that any client was told is saved. */
  latest: string;
  /** Both sides saved a write during the split, and somebody has to choose. */
  conflict: boolean;
  saved: number;
  errors: number;
  stale: number;
  lost: number;
  events: Event[];
}

export const start = (mode: Mode = 'refuse'): State => ({
  mode,
  split: false,
  value: {left: FIRST, right: FIRST},
  wrote: [],
  latest: FIRST,
  conflict: false,
  saved: 0,
  errors: 0,
  stale: 0,
  lost: 0,
  events: [],
});

const other = (side: Side): Side => (side === 'left' ? 'right' : 'left');
const name = (side: Side): string => (side === 'left' ? 'Left' : 'Right');
const note = (state: State, outcome: Outcome, text: string): State => ({
  ...state,
  events: [{id: (state.events[0]?.id ?? 0) + 1, outcome, text}, ...state.events].slice(0, 6),
});

/** Two of three copies are a majority. */
export const hasMajority = (state: State, side: Side): boolean => !state.split || COPIES[side] >= 2;
export const answers = (state: State, side: Side): boolean => state.mode === 'answer' || hasMajority(state, side);

const refuse = (state: State, side: Side, what: string): State =>
  note(
    {...state, errors: state.errors + 1},
    'error',
    `${name(side)}: ${what} refused. This side has only 1 of 3 copies.`,
  );

export function read(state: State, side: Side): State {
  if (state.conflict) return state;
  if (!answers(state, side)) return refuse(state, side, 'read');
  const value = state.value[side];
  if (value === state.latest) return note(state, 'ok', `${name(side)}: read returns ${value}, the latest value.`);
  return note(
    {...state, stale: state.stale + 1},
    'stale',
    `${name(side)}: read returns ${value}, but ${state.latest} was saved on the other side.`,
  );
}

export function write(state: State, side: Side): State {
  if (state.conflict) return state;
  if (!answers(state, side)) return refuse(state, side, 'write');
  const value = NEW[side];
  return note(
    {
      ...state,
      value: state.split ? {...state.value, [side]: value} : {left: value, right: value},
      wrote: state.split && !state.wrote.includes(side) ? [...state.wrote, side] : state.wrote,
      latest: value,
      saved: state.saved + 1,
    },
    'ok',
    `${name(side)}: ${value} is saved on ${state.split ? COPIES[side] : 3} of 3 copies.`,
  );
}

export function split(state: State): State {
  if (state.split || state.conflict) return state;
  return note({...state, split: true, wrote: []}, 'ok', 'The network splits. The sides cannot reach each other.');
}

export function heal(state: State): State {
  if (!state.split) return state;
  const healed = {...state, split: false};
  const [writer, second] = state.wrote;
  if (!writer) return note(healed, 'ok', 'The network heals. Nothing was written, so all copies are equal.');
  if (second) return note({...healed, conflict: true}, 'stale', 'The network heals. The two sides disagree.');
  const value = state.value[writer];
  return note(
    {...healed, value: {left: value, right: value}, wrote: []},
    'ok',
    `The network heals. The ${other(writer)} side copies ${value} from the ${writer} side.`,
  );
}

export function settle(state: State, keep: Side): State {
  if (!state.conflict) return state;
  const value = state.value[keep];
  return note(
    {
      ...state,
      value: {left: value, right: value},
      latest: value,
      wrote: [],
      conflict: false,
      lost: state.lost + 1,
    },
    'stale',
    `All copies now say ${value}. The other write, ${state.value[other(keep)]}, is lost.`,
  );
}

export function summarize(state: State): string {
  if (state.conflict) return 'The network is whole again, but there are two answers. Choose which write to keep.';
  if (!state.split) return 'All three copies can reach each other.';
  if (state.mode === 'refuse') return 'The network is split. Only the left side has a majority, so only it answers.';
  return state.wrote.length === 2
    ? 'The network is split. Both sides have saved a different value.'
    : 'The network is split. Both sides still answer.';
}
