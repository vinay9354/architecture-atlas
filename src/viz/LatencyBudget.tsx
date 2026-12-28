import {useState} from 'react';
import {
  compute,
  DEFAULTS,
  fmtMs,
  fmtPct,
  LIMITS,
  MAX_STAGES,
  PERCENTILES,
  pLabel,
  PRESETS,
  type Input,
  type Result,
} from './models/latency-budget';
import {Check, Choice, Group, NumberField, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './LatencyBudget.module.css';

export default function LatencyBudget() {
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const result = compute(input);
  const {stages, fanOut, retry} = input;

  const change = (part: Partial<Input>): void => setInput({...input, ...part});
  const changeFanOut = (part: Partial<Input['fanOut']>): void => change({fanOut: {...fanOut, ...part}});
  const changeRetry = (part: Partial<Input['retry']>): void => change({retry: {...retry, ...part}});
  const changeStage = (index: number, part: Partial<Input['stages'][number]>): void =>
    change({stages: stages.map((stage, i) => (i === index ? {...stage, ...part} : stage))});
  const removeStage = (index: number): void =>
    change({
      stages: stages.filter((_, i) => i !== index),
      retry: {...retry, stageIndex: Math.max(0, retry.stageIndex - (retry.stageIndex >= index ? 1 : 0))},
    });

  return (
    <VisualFrame
      title="Latency budget calculator"
      objective="Predict whether a request path meets its target, and what a retry or a fan-out costs."
      simplified="Times at one percentile are added up, which is a careful estimate, not the exact end-to-end percentile.">
      <Presets presets={PRESETS} value={input} onPick={setInput} />
      <Summary>{result.summary}</Summary>
      <Chart result={result} />
      <Findings result={result} />

      <Group legend="Target">
        <Choice
          label="Percentile of the target and the stages"
          value={input.percentile}
          options={PERCENTILES.map((p) => [p, pLabel(p)] as const)}
          onChange={(percentile) => change({percentile})}
        />
        <NumberField
          label="End-to-end target (ms)"
          value={input.targetMs}
          range={LIMITS.targetMs}
          onChange={(targetMs) => change({targetMs})}
        />
      </Group>

      <Group legend="Stages, one after another">
        <ol className={styles.stages}>
          {stages.map((stage, i) => (
            <li key={i}>
              <input
                type="text"
                maxLength={60}
                aria-label={`Name of stage ${i + 1}`}
                value={stage.name}
                onChange={(event) => changeStage(i, {name: event.target.value})}
              />
              <NumberField
                label={`Stage ${i + 1} (ms)`}
                value={stage.ms}
                range={LIMITS.stageMs}
                onChange={(ms) => changeStage(i, {ms})}
              />
              <button
                type="button"
                className="atlas-button"
                aria-label={`Remove stage ${i + 1}`}
                disabled={stages.length === 1}
                onClick={() => removeStage(i)}>
                Remove
              </button>
            </li>
          ))}
        </ol>
        <div>
          <button
            type="button"
            className="atlas-button"
            disabled={stages.length === MAX_STAGES}
            onClick={() => change({stages: [...stages, {name: `Stage ${stages.length + 1}`, ms: 10}]})}>
            Add a stage
          </button>
        </div>
      </Group>

      <Group legend="Network round trips that are not already inside a stage">
        <NumberField
          label="Round trips"
          value={input.roundTrips}
          range={LIMITS.roundTrips}
          onChange={(n) => change({roundTrips: Math.round(n)})}
        />
        <NumberField
          label="Round-trip time each (ms)"
          value={input.rttMs}
          range={LIMITS.rttMs}
          step={0.5}
          hint="In one zone about 1 ms or less, across zones 1 to 2 ms, across regions tens of ms."
          onChange={(rttMs) => change({rttMs})}
        />
      </Group>

      <Group legend="Calls to many backends at the same time">
        <Slider
          label="Backends called in parallel"
          value={fanOut.n}
          range={[0, 100]}
          text={fanOut.n ? String(fanOut.n) : 'none'}
          onChange={(n) => changeFanOut({n})}
        />
        <NumberField
          label="Time of each backend at that percentile (ms)"
          value={fanOut.callMs}
          range={LIMITS.callMs}
          onChange={(callMs) => changeFanOut({callMs})}
        />
        <NumberField
          label="Chance that one call is slower than that (%)"
          value={fanOut.tailPct}
          range={LIMITS.tailPct}
          step={0.1}
          hint="1% of calls are slower than a p99 value."
          onChange={(tailPct) => changeFanOut({tailPct})}
        />
      </Group>

      <Group legend="Timeout and retry on one stage">
        <Check
          label="Retry when the stage times out"
          value={retry.enabled}
          onChange={(enabled) => changeRetry({enabled})}
        />
        <Choice
          label="Stage that is retried"
          value={retry.stageIndex}
          options={stages.map((stage, i) => [i, `${i + 1}. ${stage.name}`] as const)}
          disabled={!retry.enabled}
          onChange={(stageIndex) => changeRetry({stageIndex})}
        />
        <NumberField
          label="Timeout per attempt (ms)"
          value={retry.timeoutMs}
          range={LIMITS.timeoutMs}
          disabled={!retry.enabled}
          onChange={(timeoutMs) => changeRetry({timeoutMs})}
        />
        <NumberField
          label="Retries"
          value={retry.retries}
          range={LIMITS.retries}
          disabled={!retry.enabled}
          onChange={(n) => changeRetry({retries: Math.round(n)})}
        />
        <NumberField
          label="Longest wait before each retry (ms)"
          value={retry.backoffMs}
          range={LIMITS.backoffMs}
          disabled={!retry.enabled}
          onChange={(backoffMs) => changeRetry({backoffMs})}
        />
      </Group>
    </VisualFrame>
  );
}

function Chart({result}: {result: Result}) {
  const {items, retry, targetMs, totalMs} = result;
  const paths = [
    {title: `Normal path, every stage at ${pLabel(result.input.percentile)}`, total: totalMs, retried: -1},
    ...(retry
      ? [
          {
            title: `Worst case, ${retry.attempts} attempts time out on stage ${retry.stageIndex + 1}`,
            total: retry.worstMs,
            retried: retry.stageIndex,
          },
        ]
      : []),
  ];
  const scale = 100 / (Math.max(targetMs, ...paths.map((path) => path.total)) * 1.02);
  const width = (ms: number): string => `${ms * scale}%`;
  return (
    <div className={styles.chart}>
      {paths.map(({title, total, retried}) => (
        <div key={title}>
          <p className={styles.pathTitle}>
            {title}: <strong>{fmtMs(total)}</strong>,{' '}
            {total <= targetMs ? `${fmtMs(targetMs - total)} to spare` : `${fmtMs(total - targetMs)} too slow`}
          </p>
          <div className={styles.track} aria-hidden="true">
            {items.map((item, i) => {
              const ms = i === retried ? total - (totalMs - item.ms) : item.ms;
              return (
                <span
                  key={item.key}
                  className={styles.part}
                  data-retried={i === retried || undefined}
                  title={`${item.label}: ${fmtMs(ms)}`}
                  style={{width: width(ms)}}>
                  <span>{i + 1}</span>
                </span>
              );
            })}
            {total > targetMs && (
              <span className={styles.over} style={{left: width(targetMs), width: width(total - targetMs)}} />
            )}
            <span className={styles.target} style={{left: width(targetMs)}} />
          </div>
        </div>
      ))}
      <p className={styles.key}>
        Vertical line: the {fmtMs(targetMs)} target.{retry && ' Striped: the stage that is retried.'} The numbers match
        this list:
      </p>
      <ol className={styles.items}>
        {items.map((item) => (
          <li key={item.key}>
            {item.label}: <strong>{fmtMs(item.ms)}</strong> ({item.sharePct.toFixed(1)}% of the target)
          </li>
        ))}
      </ol>
    </div>
  );
}

function Findings({result}: {result: Result}) {
  const {tail, retry, input} = result;
  const p = pLabel(input.percentile);
  return (
    <ul>
      {tail && (
        <>
          <li>
            With {tail.n} separate calls, each slower than {fmtMs(tail.callMs)} {fmtPct(tail.p, 2)} of the time, 1 − (1
            − {tail.p.toFixed(4)})<sup>{tail.n}</sup> = <strong>{fmtPct(tail.probAnySlow)} of requests</strong> wait for
            at least one slow call.
          </li>
          <li>
            To keep that step within {fmtMs(tail.callMs)} for {fmtPct(1 - tail.p)} of requests, each backend must meet
            it for {fmtPct(1 - tail.perCallTailNeeded, 2)} of its calls.
          </li>
        </>
      )}
      {retry ? (
        <>
          <li>
            Retrying “{retry.stageName}” can take {retry.attempts} × {fmtMs(retry.timeoutMs)} for the attempts and{' '}
            {retry.retries} × {fmtMs(retry.backoffMs)} for the waits, instead of its normal {fmtMs(retry.stageMs)}.
          </li>
          <li>
            Once the first attempt times out, {fmtMs(retry.remainingAfterFirstMs)} are left. Each retry needs{' '}
            {fmtMs(retry.neededPerRetryMs)}, so at most{' '}
            <strong>
              {retry.maxRetriesThatFit} {retry.maxRetriesThatFit === 1 ? 'retry fits' : 'retries fit'}
            </strong>
            .
          </li>
          {retry.timeoutBelowStage && (
            <li className={styles.warning}>
              <strong>Careful:</strong> the timeout is shorter than the stage’s own {p} time, so healthy calls will time
              out and be retried.
            </li>
          )}
          {!retry.firstAttemptFits && (
            <li className={styles.warning}>
              <strong>Careful:</strong> even one attempt that runs until its timeout does not fit in the target.
            </li>
          )}
        </>
      ) : (
        <li>There is no retry, so a call that times out becomes a fast error or a fallback.</li>
      )}
      <li>
        The real {p} is usually below the sum, because the stages are rarely slow on the same request. What is certain:
        at most {fmtPct(result.unionBound)} of requests take longer than {fmtMs(result.totalMs)}. Measure the whole path
        to know its real percentile.
      </li>
    </ul>
  );
}
