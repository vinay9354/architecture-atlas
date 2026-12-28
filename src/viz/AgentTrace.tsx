import {useRef, useState, type KeyboardEvent} from 'react';
import {
  clampState,
  DEFAULTS,
  fmtCU,
  fmtInt,
  fmtMs,
  getTrace,
  isModelCall,
  layout,
  LIMITS,
  moveSelection,
  PRICE_LIMITS,
  STEP_TYPES,
  stepCost,
  summarize,
  totals,
  TRACES,
  visibleSteps,
  type State,
  type Step,
  type Totals,
} from './models/agent-trace';
import {Check, Choice, Facts, Group, NumberField, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './AgentTrace.module.css';

const KEYS: Record<string, number | 'first' | 'last'> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
  Home: 'first',
  End: 'last',
};
const typeOf = (step: Step) => STEP_TYPES.find((type) => type.id === step.type)!;
const failed = (step: Step): boolean => !['none', undefined].includes(step.attrs['error.type']);

export default function AgentTrace() {
  const [state, setState] = useState<State>(() => clampState(DEFAULTS));
  const rows = useRef(new Map<number, HTMLButtonElement>());
  const trace = getTrace(state.traceId);
  const sums = totals(trace, state.pIn, state.pOut);
  const visible = visibleSteps(trace, state.filters);
  const place = visible.indexOf(state.selected);
  const step = trace.steps[state.selected]!;
  const times = layout(trace, state.compressWaits);
  const percent = (ms: number): string => `${(ms / times.end) * 100}%`;

  const change = (part: Partial<State>): void => {
    const next = clampState({...state, ...part});
    const shown = visibleSteps(getTrace(next.traceId), next.filters);
    if (!shown.includes(next.selected)) next.selected = moveSelection(next.selected, 1, shown);
    setState(next);
  };
  const move = (delta: number | 'first' | 'last'): number => {
    const selected = moveSelection(state.selected, delta, visible);
    change({selected});
    return selected;
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const delta = KEYS[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    rows.current.get(move(delta))?.focus();
  };

  return (
    <VisualFrame
      title="Agent trace viewer"
      objective="Find where an agent run spent its time, tokens and money, and why it stopped."
      simplified="These are three recorded, invented runs. No agent runs here, and prices are in made-up cost units (CU).">
      <div className={styles.pick}>
        <Choice
          label="Trace"
          value={state.traceId}
          options={TRACES.map(({id, label}) => [id, label] as const)}
          onChange={(traceId) => change({traceId, selected: 0})}
        />
      </div>
      <p>
        <strong>Task:</strong> {trace.task}
        <br />
        <strong>Outcome:</strong> {trace.outcome}
      </p>
      <Summary>{summarize(trace, sums)}</Summary>

      <div className={styles.steps} role="group" aria-label="Move through the steps">
        <button
          type="button"
          className="atlas-button"
          data-primary
          disabled={place === visible.length - 1}
          onClick={() => move(1)}>
          Next step
        </button>
        <button type="button" className="atlas-button" disabled={place <= 0} onClick={() => move(-1)}>
          Previous step
        </button>
      </div>

      <div className={styles.panes}>
        <ol className={styles.timeline} aria-label="Steps on a timeline" onKeyDown={onKeyDown}>
          {visible.map((i) => {
            const row = trace.steps[i]!;
            const {start, dur, compressed} = times.rows[i]!;
            return (
              <li key={i}>
                <button
                  ref={(button) => {
                    if (button) rows.current.set(i, button);
                    else rows.current.delete(i);
                  }}
                  type="button"
                  aria-pressed={i === state.selected}
                  tabIndex={i === state.selected ? 0 : -1}
                  onClick={() => change({selected: i})}>
                  <span className={styles.name}>
                    {i + 1}. {typeOf(row).short}
                    {failed(row) && <strong> failed</strong>}
                  </span>
                  <span className={styles.track}>
                    <span
                      className={styles.bar}
                      data-type={row.type}
                      data-failed={failed(row) || undefined}
                      data-cut={compressed || undefined}
                      style={{left: percent(start), width: percent(dur)}}
                    />
                  </span>
                  <span className={styles.time}>{fmtMs(row.dur)}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <section aria-label="Selected step" aria-live="polite" className={styles.details}>
          {visible.length === 0 ? (
            <p>Pick at least one kind of step to show.</p>
          ) : (
            <Details step={step} state={state} />
          )}
        </section>
      </div>
      <p className={styles.key}>
        Blue-green bars are model calls, grey bars are tools and checks, and striped bars are people deciding.
        {times.removed > 0 && ' Waits for people are drawn much shorter than they were.'} Use the arrow keys to move
        along the timeline.
      </p>

      <Group legend="Show">
        {STEP_TYPES.map(({id, label}) => (
          <Check
            key={id}
            label={label}
            value={state.filters[id]}
            onChange={(on) => change({filters: {...state.filters, [id]: on}})}
          />
        ))}
        <Check
          label="Shorten the waits for people"
          value={state.compressWaits}
          onChange={(compressWaits) => change({compressWaits})}
        />
      </Group>
      <Group legend="Prices, in cost units per million tokens">
        <NumberField
          label="Input"
          value={state.pIn}
          range={PRICE_LIMITS}
          step={0.1}
          onChange={(pIn) => change({pIn})}
        />
        <NumberField
          label="Output"
          value={state.pOut}
          range={PRICE_LIMITS}
          step={0.1}
          onChange={(pOut) => change({pOut})}
        />
      </Group>

      <Sums sums={sums} />
      <p className={styles.key}>Where the numbers come from: {trace.source}</p>
    </VisualFrame>
  );
}

function Details({step, state}: {step: Step; state: State}) {
  return (
    <>
      <p className={styles.stepName}>{step.name}</p>
      <p>{step.detail}</p>
      <dl>
        <dt>Kind</dt>
        <dd>{typeOf(step).label}</dd>
        <dt>Starts</dt>
        <dd>{fmtMs(step.start)} after the task</dd>
        <dt>Takes</dt>
        <dd>{fmtMs(step.dur)}</dd>
        {isModelCall(step) && (
          <>
            <dt>Tokens</dt>
            <dd>
              {fmtInt(step.tokensIn)} in, {fmtInt(step.tokensOut)} out
            </dd>
            <dt>Cost</dt>
            <dd>
              ({fmtInt(step.tokensIn)} × {state.pIn} + {fmtInt(step.tokensOut)} × {state.pOut}) ÷ 1,000,000 ={' '}
              {stepCost(step, state.pIn, state.pOut).toFixed(7)} CU
            </dd>
          </>
        )}
        {Object.entries(step.attrs).map(([name, value]) => (
          <div key={name}>
            <dt>
              <code>{name}</code>
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function Sums({sums: t}: {sums: Totals}) {
  return (
    <Facts
      caption="The whole trace, compared with AtlasMart’s limits for one task"
      rows={[
        ['Status', t.status === 'OK' ? 'Completed' : 'Stopped by a limit'],
        ['Time from start to end', `${fmtMs(t.latencyMs)} of ${fmtMs(LIMITS.wallClockMs)}`],
        ['Waiting for people', fmtMs(t.waitMs)],
        ['In model calls, tools and checks', `${fmtMs(t.modelMs)}, ${fmtMs(t.toolMs)} and ${fmtMs(t.checkMs)}`],
        ['Model calls', `${t.modelCalls} of ${LIMITS.modelCalls}`],
        ['Tool calls', `${t.toolCalls} of ${LIMITS.toolCalls}${t.retries ? `, including ${t.retries} retry` : ''}`],
        [
          'Tokens',
          `${fmtInt(t.tokensTotal)} of ${fmtInt(LIMITS.tokens)} (${fmtInt(t.tokensIn)} in, ${fmtInt(t.tokensOut)} out)`,
        ],
        ['Estimated cost', fmtCU(t.cost)],
      ]}
    />
  );
}
