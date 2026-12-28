import {useMemo, useState} from 'react';
import {
  BASE,
  clock,
  DEFAULTS,
  LIMITS,
  num,
  PER_POD,
  PODS_PER_NODE,
  PRESETS,
  RUN_S,
  simulate,
  STEP_S,
  summarize,
  type Check,
  type Input,
  type Result,
} from './models/autoscaler';
import {Facts, Group, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './Autoscaler.module.css';

export default function Autoscaler() {
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const result = useMemo(() => simulate(input), [input]);
  const change = (part: Partial<Input>): void => setInput({...input, ...part});

  return (
    <VisualFrame
      title="Autoscaler under a traffic jump"
      objective="See why capacity arrives after the traffic, and which setting shortens the gap."
      simplified={`One pod serves ${PER_POD} requests per second at 100% of its CPU request and cannot use more. Requests that find no capacity are refused, not queued. Measurements arrive at once, and added nodes stay.`}>
      <Presets presets={PRESETS} value={input} onPick={setInput} />
      <Summary>{summarize(result)}</Summary>
      <Chart result={result} />
      <Checks result={result} />

      <Group legend="Autoscaler">
        <Slider
          label="Target CPU use"
          value={input.target}
          range={LIMITS.target}
          step={5}
          text={`${input.target}%`}
          hint="Lower keeps more room free, and costs more pods."
          onChange={(target) => change({target})}
        />
        <Slider
          label="Fewest pods"
          value={input.minPods}
          range={LIMITS.minPods}
          onChange={(minPods) => change({minPods, maxPods: Math.max(minPods, input.maxPods)})}
        />
        <Slider
          label="Most pods"
          value={input.maxPods}
          range={LIMITS.maxPods}
          onChange={(maxPods) => change({maxPods, minPods: Math.min(maxPods, input.minPods)})}
        />
      </Group>
      <Group legend="Pods, nodes and traffic">
        <Slider
          label="Time a pod needs to start"
          value={input.podStartS}
          range={LIMITS.podStartS}
          step={STEP_S}
          text={`${input.podStartS} s`}
          onChange={(podStartS) => change({podStartS})}
        />
        <Slider
          label="Pods that fit on the running nodes"
          value={input.room}
          range={LIMITS.room}
          onChange={(room) => change({room})}
        />
        <Slider
          label="Time a new node needs to start"
          value={input.nodeStartS}
          range={LIMITS.nodeStartS}
          step={STEP_S}
          text={`${input.nodeStartS} s`}
          hint={`Each new node has room for ${PODS_PER_NODE} pods.`}
          onChange={(nodeStartS) => change({nodeStartS})}
        />
        <Slider
          label="Traffic in the peak"
          value={input.peak}
          range={LIMITS.peak}
          step={100}
          text={`${num(input.peak)} requests per second`}
          hint={`Before and after the peak it is ${BASE}.`}
          onChange={(peak) => change({peak})}
        />
      </Group>

      <Facts
        caption={`Totals over ${RUN_S / 60} minutes`}
        rows={[
          ['Time with too few pods', `${num(result.shortS)} s`],
          ['Refused requests', `${num(result.refused)} (${(result.refusedShare * 100).toFixed(1)}%)`],
          ['Most pods at once', num(result.mostPods)],
          ['Nodes added', num(result.nodesAdded)],
          ['Cost, in pods times minutes', num(result.podMinutes)],
        ]}
      />
    </VisualFrame>
  );
}

function Chart({result}: {result: Result}) {
  const {steps} = result;
  const highest = Math.max(...steps.flatMap((step) => [step.demand, step.capacity]));
  // The next round number, so that the scale is easy to read.
  const unit = highest > 2000 ? 1000 : highest > 1000 ? 500 : 250;
  const top = Math.ceil(highest / unit) * unit;
  const share = (value: number): string => `${(value / top) * 100}%`;
  return (
    <div className={styles.chart}>
      <p className={styles.title}>Requests per second over time</p>
      <ul className={styles.legend}>
        <li>
          <span className={styles.capacity} aria-hidden="true" /> Capacity of the ready pods
        </li>
        <li>
          <span className={styles.missing} aria-hidden="true" /> Refused: traffic above capacity
        </li>
        <li>
          <span className={styles.demandKey} aria-hidden="true" /> Traffic
        </li>
      </ul>
      <div className={styles.plot} role="img" aria-label={`Chart of traffic and capacity. ${summarize(result)}`}>
        {Array.from({length: top / unit + 1}, (_, i) => i * unit).map((value) => (
          <span key={value} className={styles.line} style={{bottom: share(value)}}>
            <span>{num(value)}</span>
          </span>
        ))}
        <div className={styles.bars}>
          {steps.map((step) => (
            <span
              key={step.startS}
              title={`${clock(step.startS)}: traffic ${num(step.demand)}, capacity ${num(step.capacity)}, ${step.ready} of ${step.pods} pods ready`}>
              <span className={styles.capacity} style={{height: share(step.capacity)}} />
              <span className={styles.missing} style={{height: share(Math.max(0, step.demand - step.capacity))}} />
              <span className={styles.demand} style={{bottom: share(step.demand)}} />
            </span>
          ))}
        </div>
      </div>
      <p className={styles.times} aria-hidden="true">
        <span>0:00</span>
        <span>Minutes</span>
        <span>{clock(RUN_S)}</span>
      </p>
    </div>
  );
}

function reason({held, result, desired}: Check, {minPods, maxPods}: Input): string {
  switch (held) {
    case 'growth':
      return `${result}, the most that one check may add`;
    case 'max':
      return `${maxPods}, the most you allow`;
    case 'min':
      return `${minPods}, the fewest you allow`;
    case 'window':
      return `${result}, the highest result of the last 5 minutes`;
    default:
      return String(desired);
  }
}

function Checks({result: {changes, input}}: {result: Result}) {
  if (!changes.length) return <p>The autoscaler checks every {STEP_S} seconds and never changes the number of pods.</p>;
  return (
    <div className="atlas-table" tabIndex={0} role="group" aria-label="Table">
      <table>
        <caption>Every check that changed the number of pods</caption>
        <thead>
          <tr>
            <th scope="col">Time</th>
            <th scope="col">Pods × use ÷ target, rounded up</th>
            <th scope="col">New number of pods</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((check) => (
            <tr key={check.atS}>
              <th scope="row">{clock(check.atS)}</th>
              <td>
                {check.over} × {check.use} ÷ {input.target} → {check.desired}
                {check.over > check.ready && ` (${check.over - check.ready} starting, counted as 0%)`}
              </td>
              <td>{reason(check, input)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
