import {useMemo, useState} from 'react';
import {
  ALGORITHM_NAMES,
  DEFAULTS,
  LIMITS,
  PATTERNS,
  RUN_MS,
  simulate,
  summarize,
  WINDOW_MS,
  type Input,
  type Result,
} from './models/rate-limiter';
import {Choice, Group, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './RateLimiter.module.css';

const EDGES = Array.from({length: RUN_MS / WINDOW_MS - 1}, (_, i) => (i + 1) * WINDOW_MS);

export default function RateLimiter() {
  const [input, setInput] = useState<Input>(DEFAULTS);
  const result = useMemo(() => simulate(input), [input]);
  const change = (part: Partial<Input>): void => setInput({...input, ...part});
  const mostPerSecond = Math.max(...result.limiters[0]!.seconds.map((s) => s.accepted + s.rejected));

  return (
    <VisualFrame
      title="Rate limiter simulator"
      objective="Compare which requests four rate limiters let through when they all have the same limit."
      simplified="There is one client and one limiter that sees every request at once. A rejected request is not sent again.">
      <Group legend="Requests and limits">
        <Choice
          label="How the client sends requests"
          value={input.pattern}
          options={PATTERNS}
          onChange={(pattern) => change({pattern})}
        />
        <Slider
          label="Limit"
          value={input.limit}
          range={LIMITS.limit}
          text={`${input.limit} in 10 seconds`}
          onChange={(limit) => change({limit})}
        />
        <Slider
          label="Bucket size"
          value={input.capacity}
          range={LIMITS.capacity}
          text={`${input.capacity} tokens`}
          hint="Only for the token bucket. The limit sets how fast it refills."
          onChange={(capacity) => change({capacity})}
        />
      </Group>
      <div className={styles.summary}>
        <Summary>{summarize(result)}</Summary>
      </div>
      <p className={styles.key}>
        One column is one second. <span className={styles.accepted} aria-hidden="true" /> Solid: passed.{' '}
        <span className={styles.rejected} aria-hidden="true" /> Striped: rejected. Dashed lines: a new fixed window
        starts.
      </p>
      {result.limiters.map((limiter) => (
        <Row key={limiter.algorithm} limiter={limiter} result={result} mostPerSecond={mostPerSecond} />
      ))}
      <p className={styles.times} aria-hidden="true">
        {[0, ...EDGES, RUN_MS].map((at) => (
          <span key={at}>{at / 1000} s</span>
        ))}
      </p>
    </VisualFrame>
  );
}

function Row({
  limiter,
  result: {input, requests},
  mostPerSecond,
}: {
  limiter: Result['limiters'][number];
  result: Result;
  mostPerSecond: number;
}) {
  const over = limiter.mostInWindow > input.limit;
  const text = `${limiter.accepted} of ${requests} passed. Most in any 10 seconds: ${limiter.mostInWindow}${over ? ', over the limit' : ''}.`;
  const height = (count: number): {height: string} => ({height: `${(count / mostPerSecond) * 100}%`});
  return (
    <div className={styles.limiter}>
      <p>
        <strong>{ALGORITHM_NAMES[limiter.algorithm]}.</strong> {text}
      </p>
      <div className={styles.plot} role="img" aria-label={`${ALGORITHM_NAMES[limiter.algorithm]}: ${text}`}>
        {EDGES.map((at) => (
          <span key={at} className={styles.edge} style={{left: `${(at / RUN_MS) * 100}%`}} />
        ))}
        {limiter.seconds.map(({accepted, rejected}, i) => (
          <span key={i} className={styles.second} title={`Second ${i}: ${accepted} passed, ${rejected} rejected`}>
            <span className={styles.rejected} style={height(rejected)} />
            <span className={styles.accepted} style={height(accepted)} />
          </span>
        ))}
      </div>
    </div>
  );
}
