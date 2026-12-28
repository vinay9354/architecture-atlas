import {useState} from 'react';
import {
  ATTEMPTS,
  BUCKET_S,
  BURST_START_S,
  DEFAULTS,
  duration,
  DURATION_S,
  LIMITS,
  num,
  PRESETS,
  RETRY_DELAY_S,
  simulate,
  summarize,
  type Input,
  type Result,
} from './models/queue-lag';
import {Choice, Facts, Group, NumberField, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './QueueLag.module.css';

const MINUTES = DURATION_S / 60;
const percent = (seconds: number): string => `${(seconds / DURATION_S) * 100}%`;

export default function QueueLag() {
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const result = simulate(input);
  const change = (part: Partial<Input>): void => setInput({...input, ...part});
  return (
    <VisualFrame
      title="Queue lag simulator"
      objective="Predict how high the lag grows after a burst, how long it takes to drain, and what broken messages do to it."
      simplified={`Every attempt takes the same time, whether it works or fails. A failed message comes back after ${RETRY_DELAY_S} seconds. Consumers are never idle while a message waits.`}>
      <Presets presets={PRESETS} value={input} onPick={setInput} />
      <Summary>{summarize(result)}</Summary>
      <Chart result={result} />

      <Group legend="Messages coming in">
        <NumberField
          label="Normal arrivals per second"
          value={input.arrivalsPerS}
          range={LIMITS.arrivalsPerS}
          onChange={(arrivalsPerS) => change({arrivalsPerS})}
        />
        <NumberField
          label="Extra messages in the burst"
          value={input.burst}
          range={LIMITS.burst}
          step={500}
          onChange={(burst) => change({burst: Math.round(burst)})}
        />
        <NumberField
          label="Length of the burst (seconds)"
          value={input.burstS}
          range={LIMITS.burstS}
          step={10}
          onChange={(burstS) => change({burstS: Math.round(burstS)})}
        />
      </Group>
      <Group legend="Consumers">
        <Slider
          label="Number of consumers"
          value={input.consumers}
          range={LIMITS.consumers}
          onChange={(consumers) => change({consumers})}
        />
        <NumberField
          label="Time per attempt (ms)"
          value={input.msPerMessage}
          range={LIMITS.msPerMessage}
          step={10}
          onChange={(msPerMessage) => change({msPerMessage})}
        />
      </Group>
      <Group legend="Failures">
        <Slider
          label="Broken messages"
          value={input.failPct}
          range={LIMITS.failPct}
          text={`${input.failPct}%`}
          hint="A broken message fails on every attempt."
          onChange={(failPct) => change({failPct})}
        />
        <Choice
          label="Attempts before the dead letter queue"
          value={input.maxAttempts}
          options={ATTEMPTS.map((n) => [n, n === 0 ? 'No limit: try forever' : String(n)] as const)}
          onChange={(maxAttempts) => change({maxAttempts})}
        />
      </Group>

      <Numbers result={result} />
    </VisualFrame>
  );
}

/** The next 1, 2 or 5 followed by zeros. */
function niceTop(value: number): number {
  const unit = 10 ** Math.floor(Math.log10(Math.max(value, 10)));
  return unit * ([1, 2, 5, 10].find((n) => n * unit >= value) ?? 10);
}

function Chart({result: {input, buckets, peakLag, lag}}: {result: Result}) {
  const top = niceTop(peakLag);
  return (
    <div className={styles.chart}>
      <p className={styles.title}>Lag: messages waiting in the queue</p>
      <div
        className={styles.plot}
        role="img"
        aria-label={`Bar chart of the lag over ${MINUTES} minutes. Highest: ${num(peakLag)} messages. At the end: ${num(lag)}.`}>
        {[1, 0.5, 0].map((part) => (
          <span key={part} className={styles.line} style={{bottom: `${part * 100}%`}}>
            <span>{num(top * part)}</span>
          </span>
        ))}
        {input.burst > 0 && (
          <span className={styles.burst} style={{left: percent(BURST_START_S), width: percent(input.burstS)}}>
            <span>Burst</span>
          </span>
        )}
        <div className={styles.bars}>
          {buckets.map((height, i) => (
            <span
              key={i}
              title={`Minute ${num((i * BUCKET_S) / 60, 1)} to ${num(((i + 1) * BUCKET_S) / 60, 1)}: up to ${num(height)}`}>
              <span style={{height: `${(height / top) * 100}%`}} />
            </span>
          ))}
        </div>
      </div>
      <p className={styles.times} aria-hidden="true">
        <span>0</span>
        <span>Time</span>
        <span>{MINUTES} min</span>
      </p>
    </div>
  );
}

function Numbers({result: r}: {result: Result}) {
  const s = r.input;
  const tries = r.attemptsEach === 1 ? '' : ` × ${num(r.attemptsEach, 2)}`;
  return (
    <>
      <Facts
        caption="The sums"
        rows={[
          [
            'Capacity',
            `${s.consumers} × 1,000 ÷ ${num(s.msPerMessage)} ms = ${num(r.capacityPerS, 1)} attempts per second`,
          ],
          [
            'Normal load',
            r.endless
              ? 'Grows all the time, because broken messages never leave'
              : `${num(s.arrivalsPerS, 1)}${tries} = ${num(r.loadPerS, 1)} attempts per second`,
          ],
          ...(r.endless
            ? []
            : ([
                [
                  'Spare capacity',
                  `${num(r.capacityPerS, 1)} − ${num(r.loadPerS, 1)} = ${num(r.sparePerS, 1)} per second`,
                ],
              ] as const)),
          [
            'Time to catch up, from the start of the burst',
            s.burst === 0
              ? 'There is no burst'
              : r.outcome === 'no-lag'
                ? 'The queue never fills'
                : r.catchUpS === undefined
                  ? 'Never: there is no spare capacity left'
                  : `${num(s.burst)}${tries} ÷ ${num(r.sparePerS, 1)} = ${duration(r.catchUpS)}`,
          ],
          [
            'Longest wait in the queue',
            r.peakLag < 1
              ? 'Less than a second'
              : `${num(r.peakLag)} ÷ ${num(r.capacityPerS, 1)} = ${duration(r.peakWaitS)}`,
          ],
        ]}
      />
      <Facts
        caption={`Where the ${num(r.arrived)} messages are after ${MINUTES} minutes`}
        rows={[
          ['Processed', num(r.done)],
          ['Waiting in the queue', num(r.lag)],
          ['Failed, waiting for the next attempt', num(r.retrying)],
          ['In the dead letter queue', num(r.deadLetters)],
          ['Attempts that failed', `${num(r.failedShare * 100, 1)}% of the work done`],
        ]}
      />
    </>
  );
}
