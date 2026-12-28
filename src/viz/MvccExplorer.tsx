import {useState} from 'react';
import {
  canRun,
  continueExample,
  LEVEL_NAMES,
  LEVELS,
  nextStatement,
  replay,
  SCENARIO_IDS,
  SCENARIOS,
  TXS,
  verdict,
  visible,
  type Level,
  type ScenarioId,
  type State,
  type Step,
  type Tx,
} from './models/mvcc';
import {Choice, Group, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './MvccExplorer.module.css';

export default function MvccExplorer() {
  const [scenario, setScenario] = useState<ScenarioId>('reread');
  const [level, setLevel] = useState<Level>('read-committed');
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const state = replay(scenario, level, steps);
  const example = continueExample(state, steps);
  const result = verdict(state);
  return (
    <VisualFrame
      title="Two transactions, one set of rows"
      objective="See which version of a row each transaction reads, and which level stops which anomaly."
      simplified="Two short transactions on one or two rows, modeled on PostgreSQL. When serializable must stop one of two transactions, the model always stops the one that has not committed yet. PostgreSQL may choose differently.">
      <Group legend="What happens">
        <Choice
          label="Situation"
          value={scenario}
          options={SCENARIO_IDS.map((id) => [id, SCENARIOS[id].name] as const)}
          onChange={(id) => {
            setScenario(id);
            setSteps([]);
          }}
        />
        <Choice
          label="Isolation level of both"
          value={level}
          options={LEVELS.map((id) => [id, LEVEL_NAMES[id]] as const)}
          onChange={(id) => {
            setLevel(id);
            setSteps([]);
          }}
        />
      </Group>
      <p className={styles.story}>{SCENARIOS[scenario].story}</p>

      <div className={styles.controls}>
        <button
          type="button"
          className="atlas-button"
          data-primary
          disabled={!example}
          onClick={() => setSteps(example!)}>
          Next step of the example
        </button>
        <button
          type="button"
          className="atlas-button"
          disabled={steps.length === 0}
          onClick={() => setSteps(steps.slice(0, -1))}>
          Undo
        </button>
        <button type="button" className="atlas-button" disabled={steps.length === 0} onClick={() => setSteps([])}>
          Start over
        </button>
      </div>
      <Summary>{result.text}</Summary>

      <div className={styles.transactions}>
        {TXS.map((tx) => (
          <Transaction key={tx} tx={tx} state={state} onStep={(step) => setSteps([...steps, step])} />
        ))}
      </div>

      <p className={styles.title}>Versions of each row, newest last</p>
      <div className={styles.rows}>
        {Object.keys(state.rows).map((row) => (
          <Versions key={row} row={row} state={state} />
        ))}
      </div>

      <p className={styles.title}>What happened</p>
      <ol className={styles.events}>
        {state.events.length === 0 && (
          <li>Nothing yet. Follow the example, or choose yourself which transaction runs next.</li>
        )}
        {state.events.map((event, i) => (
          <li key={i} data-problem={event.problem || undefined}>
            <strong>{event.tx}.</strong> {event.text}
          </li>
        ))}
      </ol>
    </VisualFrame>
  );
}

function Transaction({tx, state, onStep}: {tx: Tx; state: State; onStep: (step: Step) => void}) {
  const {status} = state.tx[tx];
  const statement = nextStatement(state, tx);
  return (
    <div className={styles.transaction} role="group" aria-label={`Transaction ${tx}`}>
      <p className={styles.name}>
        Transaction {tx}: {status === 'ready' ? 'not started' : status}
      </p>
      {statement && status !== 'failed' && (
        <p>
          Next: <code>{statement.sql}</code>
        </p>
      )}
      {status === 'failed' ? (
        <button type="button" className="atlas-button" onClick={() => onStep(`retry ${tx}`)}>
          Start {tx} again
        </button>
      ) : (
        <button type="button" className="atlas-button" disabled={!canRun(state, tx)} onClick={() => onStep(tx)}>
          {statement ? `${tx}: ${statement.label}` : `${tx} is finished`}
        </button>
      )}
    </div>
  );
}

function Versions({row, state}: {row: string; state: State}) {
  const {rows, show} = SCENARIOS[state.scenario];
  const readers = TXS.filter((tx) => ['ready', 'open', 'waiting'].includes(state.tx[tx].status));
  return (
    <div>
      <p className={styles.name}>{rows[row]!.name}</p>
      <ol className={styles.versions}>
        {state.rows[row]!.map((version, i) => {
          const seenBy = readers.filter((tx) => visible(state, tx, row) === version);
          return (
            <li key={i} data-open={version.committed === undefined || undefined}>
              <strong>{show(version.value)}</strong>
              <span>
                {version.by ? `by ${version.by}, ${version.committed ? 'committed' : 'not committed'}` : 'from before'}
              </span>
              {seenBy.length > 0 && (
                <span className={styles.seen}>
                  {seenBy.length === 2 ? 'A and B read this' : `${seenBy[0]} reads this`}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
