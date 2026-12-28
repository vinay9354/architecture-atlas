import {useEffect, useState} from 'react';
import {
  DEFAULTS,
  LIMITS,
  num,
  pct,
  POLICIES,
  POLICY_NAMES,
  PRESETS,
  simulate,
  summarize,
  topShare,
  type Input,
  type Result,
} from './models/cache';
import {Check, Choice, Facts, Group, NumberField, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './CacheExplorer.module.css';

/** A replay can take a few hundred milliseconds, so wait until the reader stops typing. */
const WAIT_MS = 150;

export default function CacheExplorer() {
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const [shown, setShown] = useState(() => ({input, result: simulate(input)}));

  useEffect(() => {
    if (shown.input === input) return undefined;
    const timer = setTimeout(() => setShown({input, result: simulate(input)}), WAIT_MS);
    return () => clearTimeout(timer);
  }, [input, shown]);

  const {result} = shown;
  const change = (part: Partial<Input>): void => setInput({...input, ...part});
  return (
    <VisualFrame
      title="Cache hit and miss explorer"
      objective="Predict how popularity, cache size and time to live change the hit ratio and the load on the database."
      simplified="Loading a value from the database is instant, eviction is exact, and many readers never miss on the same key at once.">
      <Presets presets={PRESETS} value={input} onPick={setInput} />
      <Summary>{summarize(result)}</Summary>
      <Chart result={result} />

      <Group legend="Traffic">
        <Slider
          label="Key skew"
          value={input.skew}
          range={LIMITS.skew}
          step={0.1}
          text={input.skew === 0 ? '0 (all keys equal)' : input.skew.toFixed(1)}
          hint="At 0 every key is equally popular. At 1 or more a few keys get most of the reads."
          onChange={(skew) => change({skew})}
        />
        <NumberField
          label="Distinct keys (shipments)"
          value={input.keys}
          range={LIMITS.keys}
          onChange={(n) => change({keys: Math.round(n)})}
        />
        <NumberField
          label="Reads per second"
          value={input.readsPerS}
          range={LIMITS.readsPerS}
          onChange={(readsPerS) => change({readsPerS})}
        />
        <NumberField
          label="Updates per second, spread over all keys"
          value={input.updatesPerS}
          range={LIMITS.updatesPerS}
          step={0.1}
          onChange={(updatesPerS) => change({updatesPerS})}
        />
      </Group>
      <Group legend="Cache">
        <NumberField
          label="Capacity (entries)"
          value={input.slots}
          range={LIMITS.slots}
          onChange={(n) => change({slots: Math.round(n)})}
        />
        <Choice
          label="Eviction policy"
          value={input.policy}
          options={POLICIES.map((policy) => [policy, POLICY_NAMES[policy]] as const)}
          onChange={(policy) => change({policy})}
        />
        <NumberField
          label="TTL, the time to live (seconds)"
          value={input.ttlS}
          range={LIMITS.ttlS}
          onChange={(ttlS) => change({ttlS})}
        />
        <Check
          label="Delete-on-write invalidation"
          hint="An update deletes the cached copy of its key."
          value={input.invalidate}
          onChange={(invalidate) => change({invalidate})}
        />
        <Check
          label="Start with an empty (cold) cache"
          value={input.coldStart}
          hint="If off, the same traffic first runs once without being measured."
          onChange={(coldStart) => change({coldStart})}
        />
      </Group>
      <Group legend="Latency">
        <NumberField
          label="Reading the cache (ms)"
          value={input.hitMs}
          range={LIMITS.hitMs}
          step={0.1}
          onChange={(hitMs) => change({hitMs})}
        />
        <NumberField
          label="Extra time to read the database on a miss (ms)"
          value={input.missMs}
          range={LIMITS.missMs}
          onChange={(missMs) => change({missMs})}
        />
      </Group>

      <Numbers result={result} />
    </VisualFrame>
  );
}

function Chart({result: {buckets, bucketS, hitRatio, input}}: {result: Result}) {
  const first = buckets[0]!;
  const last = buckets.at(-1)!;
  return (
    <div className={styles.chart}>
      <p className={styles.title}>
        Hit ratio in each {num(bucketS)}-second window. Dashed line: {pct(hitRatio)} overall.
      </p>
      <div
        className={styles.plot}
        role="img"
        aria-label={`Bar chart of the hit ratio over ${num(input.durationS)} seconds. First window ${pct(first.hitRatio)}, last window ${pct(last.hitRatio)}, overall ${pct(hitRatio)}.`}>
        {[1, 0.75, 0.5, 0.25, 0].map((ratio) => (
          <span key={ratio} className={styles.line} style={{bottom: `${ratio * 100}%`}}>
            <span>{ratio * 100}%</span>
          </span>
        ))}
        <div className={styles.bars}>
          {buckets.map((bucket) => (
            <span
              key={bucket.startS}
              title={`${num(bucket.startS)} to ${num(bucket.startS + bucketS)} s: ${pct(bucket.hitRatio)}`}>
              <span style={{height: `${bucket.hitRatio * 100}%`}} />
            </span>
          ))}
        </div>
        <span className={styles.overall} style={{bottom: `${hitRatio * 100}%`}} />
      </div>
      <p className={styles.times} aria-hidden="true">
        <span>0 s</span>
        <span>Simulated time</span>
        <span>{num(input.durationS)} s</span>
      </p>
    </div>
  );
}

function Numbers({result: r}: {result: Result}) {
  const s = r.input;
  const everyS = s.updatesPerS > 0 ? s.keys / s.updatesPerS : undefined;
  return (
    <>
      <Facts
        caption={`Results over ${num(s.durationS)} simulated seconds, ${s.coldStart ? 'from an empty cache' : 'after a warm-up of the same length'}`}
        rows={[
          ['Reads (hits and misses)', `${num(r.reads)} (${num(r.hits)} and ${num(r.misses)})`],
          ['Hit ratio', pct(r.hitRatio)],
          [
            'Mean read latency',
            `${num(s.hitMs, 1)} + (1 − ${r.hitRatio.toFixed(3)}) × ${num(s.missMs)} = ${num(r.meanLatencyMs, 2)} ms`,
          ],
          ['Database reads per second', num(r.dbReadsPerS, 1)],
          ['Database writes per second', num(r.writesPerS, 1)],
          [
            'Stale reads',
            `${num(r.stale)} (${pct(r.staleShare, 2)} of reads)${r.stale ? `, ${num(r.meanStalenessS, 1)} s old on average and ${num(r.maxStalenessS, 1)} s at most` : ''}`,
          ],
          ['Evictions', num(r.evictions)],
        ]}
      />
      <ul>
        <li>
          {everyS === undefined
            ? 'No key is ever updated. '
            : `Each key is updated about every ${num(everyS)} s, and an entry lives for ${num(s.ttlS)} s. `}
          {s.invalidate
            ? 'An update deletes the entry, so a hit is never stale in this model.'
            : 'Without deletion, a copy can stay stale until its time to live ends.'}
        </li>
        <li>
          The 100 most popular keys get {pct(topShare(s.keys, s.skew, Math.min(100, s.keys)))} of the reads. A cache of{' '}
          {num(s.slots)} entries has room for keys that get {pct(topShare(s.keys, s.skew, Math.min(s.slots, s.keys)))},
          but entries also expire and get deleted, so the hit ratio stays below that.
        </li>
        {s.slots < s.keys && r.evictions > 0 && (
          <li>The cache is full and evicts entries. Compare the other eviction policies at this size.</li>
        )}
      </ul>
    </>
  );
}
