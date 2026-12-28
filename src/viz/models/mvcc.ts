/** Two transactions on versioned rows, following the rules in PostgreSQL's documentation on transaction isolation. */

export type Level = 'read-committed' | 'repeatable-read' | 'serializable';
export const LEVELS: readonly Level[] = ['read-committed', 'repeatable-read', 'serializable'];
export const LEVEL_NAMES: Record<Level, string> = {
  'read-committed': 'Read committed (the default)',
  'repeatable-read': 'Repeatable read (one snapshot)',
  serializable: 'Serializable',
};

export type Tx = 'A' | 'B';
export const TXS: readonly Tx[] = ['A', 'B'];
const other = (tx: Tx): Tx => (tx === 'A' ? 'B' : 'A');

type Vars = Record<string, number>;

interface Statement {
  /** What the button says. */
  label: string;
  sql: string;
  /** Rows to read. The sum of their values is stored under `as`. */
  read?: {rows: readonly string[]; as: string};
  /** `current` is the value the database itself finds in the row when it changes it. */
  write?: {row: string; value: (vars: Vars, current: number) => number; when?: (vars: Vars) => boolean};
}
const COMMIT: Statement = {label: 'Commit', sql: 'COMMIT'};

export type ScenarioId = 'reread' | 'lost' | 'atomic' | 'skew';
interface Scenario {
  name: string;
  story: string;
  rows: Record<string, {name: string; value: number}>;
  show: (value: number) => string;
  program: Record<Tx, readonly Statement[]>;
  /** An order that causes trouble when the level allows it. */
  example: readonly Tx[];
  /** Looks only at a run in which both transactions committed. */
  problem: (vars: Record<Tx, Vars>, values: Record<string, number>) => string | undefined;
  fine: string;
}

const sale = (sold: number): readonly Statement[] => [
  {label: 'Read the stock', sql: 'SELECT stock', read: {rows: ['stock'], as: 'seen'}},
  {
    label: `Save what was read minus ${sold}`,
    sql: `UPDATE SET stock = (value read) - ${sold}`,
    write: {row: 'stock', value: (vars) => vars.seen! - sold},
  },
  COMMIT,
];
const oneStatementSale = (sold: number): readonly Statement[] => [
  {
    label: `Subtract ${sold} in one statement`,
    sql: `UPDATE SET stock = stock - ${sold}`,
    write: {row: 'stock', value: (_, current) => current - sold},
  },
  COMMIT,
];
const leave = (doctor: string, name: string): readonly Statement[] => [
  {label: 'Count who is on call', sql: 'SELECT count(on call)', read: {rows: ['ana', 'ben'], as: 'count'}},
  {
    label: `Take ${name} off call, if two were counted`,
    sql: `UPDATE SET on_call = false for ${name}`,
    write: {row: doctor, value: () => 0, when: (vars) => vars.count! >= 2},
  },
  COMMIT,
];

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  reread: {
    name: 'A report reads twice',
    story: 'A is a report that reads the stock two times. B changes the stock from 10 to 4 in between.',
    rows: {stock: {name: 'Stock', value: 10}},
    show: String,
    program: {
      A: [
        {label: 'Read the stock', sql: 'SELECT stock', read: {rows: ['stock'], as: 'first'}},
        {label: 'Read the stock again', sql: 'SELECT stock', read: {rows: ['stock'], as: 'second'}},
        COMMIT,
      ],
      B: [{label: 'Set the stock to 4', sql: 'UPDATE SET stock = 4', write: {row: 'stock', value: () => 4}}, COMMIT],
    },
    example: ['A', 'B', 'B', 'A', 'A'],
    problem: ({A}) =>
      A.first === A.second
        ? undefined
        : `Non-repeatable read: A read the same row twice and got ${A.first}, then ${A.second}.`,
    fine: 'A read the same value both times.',
  },
  lost: {
    name: 'Two sales, read then write',
    story: 'The stock is 10. A sells 3 and B sells 2. Each reads the stock, calculates in the application, and saves.',
    rows: {stock: {name: 'Stock', value: 10}},
    show: String,
    program: {A: sale(3), B: sale(2)},
    example: ['A', 'B', 'A', 'B', 'A', 'B'],
    problem: (_, {stock}) =>
      stock === 5 ? undefined : `Lost update: both sales were confirmed, but the stock is ${stock} instead of 5.`,
    fine: 'Both sales count. The stock is 5.',
  },
  atomic: {
    name: 'Two sales, one statement each',
    story: 'The same two sales, but the database does the subtraction inside the UPDATE.',
    rows: {stock: {name: 'Stock', value: 10}},
    show: String,
    program: {A: oneStatementSale(3), B: oneStatementSale(2)},
    example: ['A', 'B', 'A', 'B'],
    problem: (_, {stock}) =>
      stock === 5 ? undefined : `Lost update: both sales were confirmed, but the stock is ${stock} instead of 5.`,
    fine: 'Both sales count. The stock is 5.',
  },
  skew: {
    name: 'Two doctors leave',
    story:
      'At least one doctor must be on call. Ana (A) and Ben (B) both want to leave. Each first counts who is there.',
    rows: {ana: {name: 'Ana', value: 1}, ben: {name: 'Ben', value: 1}},
    show: (value) => (value ? 'on call' : 'off call'),
    program: {A: leave('ana', 'Ana'), B: leave('ben', 'Ben')},
    example: ['A', 'B', 'A', 'B', 'A', 'B'],
    problem: (_, {ana, ben}) => (ana! + ben! > 0 ? undefined : 'Write skew: both left, and nobody is on call.'),
    fine: 'At least one doctor is still on call.',
  },
};
export const SCENARIO_IDS = Object.keys(SCENARIOS) as ScenarioId[];

export interface Version {
  value: number;
  /** Nobody wrote the first version during the run. */
  by?: Tx;
  /** The place in the order of commits. Undefined while the writer has not committed. */
  committed?: number;
}
export type Status = 'ready' | 'open' | 'waiting' | 'committed' | 'failed';
interface TxState {
  status: Status;
  /** How many of its statements have finished. */
  done: number;
  vars: Vars;
  /** The newest commit it may see. Read committed takes a new one for each statement. */
  snapshot?: number;
  /** The rows it read, with the version it got. */
  reads: {row: string; version: Version}[];
  /** The database has decided that this transaction may not commit. */
  doomed?: boolean;
}
export interface State {
  scenario: ScenarioId;
  level: Level;
  rows: Record<string, Version[]>;
  tx: Record<Tx, TxState>;
  commits: number;
  events: {tx: Tx; text: string; problem?: boolean}[];
}
/** A step runs a transaction's next statement. A retry starts a failed transaction from the beginning. */
export type Step = Tx | 'retry A' | 'retry B';

export const UPDATE_ERROR = 'could not serialize access due to concurrent update';
export const SKEW_ERROR = 'could not serialize access due to read/write dependencies among transactions';

const fresh = (): TxState => ({status: 'ready', done: 0, vars: {}, reads: []});

export const start = (scenario: ScenarioId, level: Level): State => ({
  scenario,
  level,
  rows: Object.fromEntries(
    Object.entries(SCENARIOS[scenario].rows).map(([key, {value}]) => [key, [{value, committed: 0}]]),
  ),
  tx: {A: fresh(), B: fresh()},
  commits: 0,
  events: [],
});

export const nextStatement = (state: State, tx: Tx): Statement | undefined =>
  SCENARIOS[state.scenario].program[tx][state.tx[tx].done];

/** The version of a row that a statement of `tx` finds if it runs now. */
export function visible(state: State, tx: Tx, row: string): Version {
  const {snapshot} = state.tx[tx];
  const limit = state.level === 'read-committed' ? state.commits : (snapshot ?? state.commits);
  const mayBeSeen = (version: Version): boolean =>
    (version.by === tx && version.committed === undefined) || (version.committed ?? Infinity) <= limit;
  return state.rows[row]!.filter(mayBeSeen).at(-1)!;
}

/** True if `reader` read a row that the other transaction then changed: in any order "one after the other", the reader
 *  must come first. */
const mustComeFirst = (state: State, reader: Tx): boolean =>
  state.tx[reader].reads.some(({row, version}) =>
    state.rows[row]!.some(
      (v) => v.by === other(reader) && state.rows[row]!.indexOf(v) > state.rows[row]!.indexOf(version),
    ),
  );
const inCircle = (state: State): boolean => mustComeFirst(state, 'A') && mustComeFirst(state, 'B');

const log = (state: State, tx: Tx, text: string, problem = false): void => {
  state.events.push({tx, text, problem});
};

function fail(state: State, tx: Tx, error: string): void {
  for (const row of Object.keys(state.rows))
    state.rows[row] = state.rows[row]!.filter((version) => version.by !== tx || version.committed !== undefined);
  state.tx[tx].status = 'failed';
  log(state, tx, `Error: ${error}. Everything this transaction did is undone.`, true);
  resume(state, other(tx));
}

/** Lets a waiting transaction continue once the row is free. */
function resume(state: State, tx: Tx): void {
  if (state.tx[tx].status !== 'waiting') return;
  state.tx[tx].status = 'open';
  change(state, tx, true);
}

function change(state: State, tx: Tx, waited = false): void {
  const me = state.tx[tx];
  const {write} = nextStatement(state, tx)!;
  const {row, value, when} = write!;
  const {show, rows} = SCENARIOS[state.scenario];
  if (when && !when(me.vars)) {
    me.done++;
    log(state, tx, 'Nothing to do, because only one doctor was counted.');
    return;
  }
  const newest = state.rows[row]!.at(-1)!;
  if (newest.by === other(tx) && newest.committed === undefined) {
    me.status = 'waiting';
    log(state, tx, `Waits, because ${other(tx)} has changed this row and has not committed.`);
    return;
  }
  if (state.level !== 'read-committed' && newest.committed !== undefined && newest.committed > me.snapshot!) {
    fail(state, tx, UPDATE_ERROR);
    return;
  }
  const version: Version = {value: value(me.vars, newest.value), by: tx};
  state.rows[row]!.push(version);
  me.done++;
  log(
    state,
    tx,
    `${waited ? 'The wait is over. Writes' : 'Writes'} a new version: ${rows[row]!.name} ${show(version.value)}. Not committed yet.`,
  );
}

function read(state: State, tx: Tx): void {
  const me = state.tx[tx];
  const {rows, as} = nextStatement(state, tx)!.read!;
  const found = rows.map((row) => ({row, version: visible(state, tx, row)}));
  me.reads.push(...found);
  me.vars[as] = found.reduce((sum, {version}) => sum + version.value, 0);
  me.done++;
  log(state, tx, state.scenario === 'skew' ? `Counts ${me.vars[as]} on call.` : `Reads ${me.vars[as]}.`);
}

function commit(state: State, tx: Tx): void {
  const me = state.tx[tx];
  state.commits++;
  for (const versions of Object.values(state.rows))
    for (const version of versions) if (version.by === tx) version.committed ??= state.commits;
  me.status = 'committed';
  me.done++;
  log(state, tx, 'Commits. Its changes are now visible to new snapshots.');
  if (state.level === 'serializable' && inCircle(state) && state.tx[other(tx)].status !== 'committed')
    state.tx[other(tx)].doomed = true;
  resume(state, other(tx));
}

export const canRun = (state: State, tx: Tx): boolean => ['ready', 'open'].includes(state.tx[tx].status);

/** Runs one step on a copy. A step that is not possible now changes nothing. */
export function run(before: State, step: Step): State {
  const state = structuredClone(before);
  if (step === 'retry A' || step === 'retry B') {
    const tx = step === 'retry A' ? 'A' : 'B';
    if (state.tx[tx].status !== 'failed') return before;
    state.tx[tx] = fresh();
    log(state, tx, 'Starts again from the beginning.');
    return state;
  }
  if (!canRun(state, step)) return before;
  const me = state.tx[step];
  if (me.doomed) {
    fail(state, step, SKEW_ERROR);
    return state;
  }
  me.status = 'open';
  me.snapshot ??= state.commits;
  const statement = nextStatement(state, step)!;
  if (statement.read) read(state, step);
  else if (statement.write) change(state, step);
  else {
    commit(state, step);
    return state;
  }
  // The other one has committed already, so this one is the only one that can still give way.
  if (
    state.level === 'serializable' &&
    me.status === 'open' &&
    state.tx[other(step)].status === 'committed' &&
    inCircle(state)
  )
    fail(state, step, SKEW_ERROR);
  return state;
}

export const replay = (scenario: ScenarioId, level: Level, steps: readonly Step[]): State =>
  steps.reduce(run, start(scenario, level));

/** The next step of the example order that still does something, and the steps to get there. */
export function continueExample(state: State, steps: readonly Step[]): Step[] | undefined {
  const {example} = SCENARIOS[state.scenario];
  if (steps.some((step, i) => step !== example[i])) return undefined;
  const next = example.findIndex((tx, i) => i >= steps.length && canRun(state, tx));
  return next < 0 ? undefined : example.slice(0, next + 1);
}

export interface Verdict {
  kind: 'running' | 'fine' | 'problem';
  text: string;
}
export function verdict(state: State): Verdict {
  const {A, B} = state.tx;
  const {problem, fine} = SCENARIOS[state.scenario];
  if (A.status === 'committed' && B.status === 'committed') {
    const values = Object.fromEntries(
      Object.entries(state.rows).map(([row, versions]) => [row, versions.at(-1)!.value]),
    );
    const found = problem({A: A.vars, B: B.vars}, values);
    return found ? {kind: 'problem', text: found} : {kind: 'fine', text: `Both committed. ${fine}`};
  }
  const failed = TXS.find((tx) => state.tx[tx].status === 'failed');
  if (failed)
    return {
      kind: 'running',
      text: `The database stopped ${failed} to prevent an anomaly. The application must start ${failed} again.`,
    };
  const waiting = TXS.find((tx) => state.tx[tx].status === 'waiting');
  if (waiting) return {kind: 'running', text: `${waiting} waits until ${other(waiting)} commits or fails.`};
  return {kind: 'running', text: state.events.length ? 'Not finished yet.' : 'Nothing has run yet.'};
}
