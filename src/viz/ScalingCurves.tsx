import {useState, type ReactNode} from 'react';
import {
  DEFAULTS,
  LIMITS,
  responseFactor,
  simulate,
  speedup,
  summarize,
  type Input,
  type Result,
  type View,
} from './models/scaling-curves';
import {Choice, Facts, Group, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './ScalingCurves.module.css';

const VIEWS: readonly (readonly [View, string])[] = [
  ['waiting', 'Response time when servers get busier'],
  ['workers', 'Throughput when you add workers'],
];
/** The waiting chart stops here, because the curve has no end. */
const TOP_FACTOR = 20;
const TOP_WORKERS = LIMITS.workers[1];

export default function ScalingCurves() {
  const [input, setInput] = useState<Input>(DEFAULTS);
  const result = simulate(input);
  const change = (part: Partial<Input>): void => setInput({...input, ...part});

  return (
    <VisualFrame
      title="Scaling curves"
      objective="See why a system gets slow before it is full, and why adding workers stops helping."
      simplified="The first curve assumes random arrivals, random amounts of work and one shared line (the M/M/c queue), and shows averages. The second is a formula that you would fit to your own measurements (the Universal Scalability Law).">
      <Choice label="Curve" value={input.view} options={VIEWS} onChange={(view) => change({view})} />
      <div className={styles.summary}>
        <Summary>{summarize(result)}</Summary>
      </div>
      {input.view === 'waiting' ? (
        <>
          <WaitingChart result={result} />
          <Group legend="Servers with one shared line">
            <Slider
              label="How busy the servers are"
              value={input.busyPct}
              range={LIMITS.busyPct}
              text={`${input.busyPct}%`}
              onChange={(busyPct) => change({busyPct})}
            />
            <Slider
              label="Servers"
              value={input.servers}
              range={LIMITS.servers}
              onChange={(servers) => change({servers})}
            />
            <Slider
              label="Work for one request"
              value={input.serviceMs}
              range={[10, 200]}
              step={10}
              text={`${input.serviceMs} ms`}
              onChange={(serviceMs) => change({serviceMs})}
            />
          </Group>
          <Facts
            caption="Averages"
            rows={[
              ['Requests per second', result.perSecond.toFixed(1)],
              ['Time in line', `${Math.round(result.waitMs)} ms`],
              ['Response time', `${Math.round(result.responseMs)} ms`],
              [
                'Requests in the system (Little’s law)',
                `${result.perSecond.toFixed(1)} × ${(result.responseMs / 1000).toFixed(3)} s = ${result.inSystem.toFixed(1)}`,
              ],
            ]}
          />
        </>
      ) : (
        <>
          <WorkersChart result={result} />
          <Group legend="Workers that share something">
            <Slider
              label="Workers"
              value={input.workers}
              range={LIMITS.workers}
              onChange={(workers) => change({workers})}
            />
            <Slider
              label="Work that only one can do at a time"
              value={input.serialPct}
              range={LIMITS.serialPct}
              step={0.5}
              text={`${input.serialPct}%`}
              onChange={(serialPct) => change({serialPct})}
            />
            <Slider
              label="Cost of agreement for each pair"
              value={input.agreePct}
              range={LIMITS.agreePct}
              step={0.01}
              text={`${input.agreePct}%`}
              onChange={(agreePct) => change({agreePct})}
            />
          </Group>
          <Facts
            caption={`With ${input.workers} workers`}
            rows={[
              ['Perfect scaling', `${input.workers} times one worker`],
              ['With waiting for each other', `${result.amdahl.toFixed(1)} times`],
              ['With waiting and agreement', `${result.speedup.toFixed(1)} times`],
              [
                'Limit of the dashed curve',
                Number.isFinite(result.amdahlLimit) ? `${result.amdahlLimit.toFixed(1)} times` : 'none',
              ],
              ['Peak of the solid curve', Number.isFinite(result.best) ? `${Math.round(result.best)} workers` : 'none'],
            ]}
          />
        </>
      )}
    </VisualFrame>
  );
}

function WaitingChart({result: {input, factor}}: {result: Result}) {
  const curve = (servers: number): string =>
    path((x) => responseFactor(x * (LIMITS.busyPct[1] / 100), servers) / TOP_FACTOR);
  const many = input.servers > 1;
  return (
    <Chart
      label={`Line chart. Response time at ${input.busyPct}% busy: ${factor.toFixed(1)} times the work of one request.`}
      above="Response time, in multiples of the work for one request"
      below="How busy the servers are"
      rows={[0, 5, 10, 15, 20].map((n) => [n / TOP_FACTOR, `${n}×`])}
      columns={[0, 25, 50, 75].map((n) => [n / LIMITS.busyPct[1], `${n}%`])}
      point={{x: input.busyPct / LIMITS.busyPct[1], y: factor / TOP_FACTOR}}
      lines={[
        ...(many ? [{d: curve(1), kind: 'dashed' as const, name: 'one server'}] : []),
        {d: curve(input.servers), kind: 'solid' as const, name: many ? `${input.servers} servers` : 'one server'},
      ]}
    />
  );
}

function WorkersChart({result: {input, speedup: now}}: {result: Result}) {
  const serial = input.serialPct / 100;
  const agree = input.agreePct / 100;
  const workersAt = (x: number): number => 1 + x * (TOP_WORKERS - 1);
  // Enough height for the dashed curve, but never less than 10 and in whole steps of the grid.
  const step = [2.5, 5, 10, 16].find((n) => n * 4 >= speedup(TOP_WORKERS, serial, 0)) ?? 16;
  const top = step * 4;
  return (
    <Chart
      label={`Line chart. ${input.workers} workers do the work of ${now.toFixed(1)}.`}
      above="Throughput, compared with one worker"
      below="Workers"
      rows={[0, 1, 2, 3, 4].map((n) => [n / 4, String(n * step)])}
      columns={[1, 16, 32, 48, 64].map((n) => [(n - 1) / (TOP_WORKERS - 1), String(n)])}
      point={{x: (input.workers - 1) / (TOP_WORKERS - 1), y: now / top}}
      lines={[
        {d: path((x) => workersAt(x) / top), kind: 'dotted', name: 'perfect scaling'},
        {d: path((x) => speedup(workersAt(x), serial, 0) / top), kind: 'dashed', name: 'waiting for each other'},
        {d: path((x) => speedup(workersAt(x), serial, agree) / top), kind: 'solid', name: 'waiting and agreement'},
      ]}
    />
  );
}

/** A curve in a square of 100 by 100. `y` gives the height for a place from 0 to 1. It stops at the upper edge. */
function path(y: (x: number) => number): string {
  const points: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const height = y(i / 200);
    points.push(`${i / 2} ${100 - Math.min(1, height) * 100}`);
    if (height >= 1) break;
  }
  return `M${points.join('L')}`;
}

interface ChartProps {
  label: string;
  above: string;
  below: string;
  /** Places from 0 to 1, with their labels. */
  rows: [number, string][];
  columns: [number, string][];
  point: {x: number; y: number};
  lines: {d: string; kind: 'solid' | 'dashed' | 'dotted'; name: ReactNode}[];
}

function Chart({label, above, below, rows, columns, point, lines}: ChartProps) {
  return (
    <div className={styles.chart}>
      <p className={styles.key}>
        {above}.{' '}
        {lines.map((line) => (
          <span key={line.kind} className={styles.name}>
            <svg viewBox="0 0 30 4" aria-hidden="true">
              <path d="M0 2L30 2" className={styles[line.kind]} />
            </svg>{' '}
            {line.kind}: {line.name}
          </span>
        ))}
      </p>
      <div className={styles.plot} role="img" aria-label={label}>
        {rows.map(([at, text]) => (
          <span key={text} className={styles.row} style={{bottom: `${at * 100}%`}}>
            <span>{text}</span>
          </span>
        ))}
        <svg className={styles.lines} viewBox="0 0 100 100" preserveAspectRatio="none">
          {lines.map((line) => (
            <path key={line.kind} d={line.d} className={styles[line.kind]} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <span className={styles.here} style={{left: `${point.x * 100}%`}} />
        <span
          className={styles.point}
          data-above={point.y > 1 || undefined}
          style={{left: `${point.x * 100}%`, bottom: `${Math.min(1, point.y) * 100}%`}}
        />
      </div>
      <div className={styles.columns} aria-hidden="true">
        {columns.map(([at, text]) => (
          <span key={text} style={{left: `${at * 100}%`}}>
            {text}
          </span>
        ))}
      </div>
      <p className={styles.below}>{below}</p>
    </div>
  );
}
