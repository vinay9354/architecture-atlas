import {useState} from 'react';
import {
  DEFAULTS,
  DESIGNS,
  grow,
  LIMIT_WORDS,
  LIMITS,
  people,
  percent,
  short,
  SIZES,
  storage,
  summarize,
  withSize,
  WRITES_PER_UPLOAD,
  type Input,
  type Limit,
  type Part,
  type Result,
} from './models/design-growth';
import {Facts, Group, NumberField, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './DesignGrowth.module.css';

const ROWS = [
  ['front', 'In front'],
  ['work', 'Doing the work'],
  ['data', 'Keeping the data'],
] as const;

export default function DesignGrowth() {
  const [input, setInput] = useState<Input>(DEFAULTS);
  const result = grow(input);
  const change = (part: Partial<Input>): void => setInput({...input, ...part});
  const changed = JSON.stringify(withSize(input, DEFAULTS.users)) !== JSON.stringify(DEFAULTS);
  return (
    <VisualFrame
      title="One photo service, five sizes"
      objective="See which limit ends each design, and which part is added because of it."
      simplified="Every number here is an assumption, and load is spread evenly. Real limits come from measuring your own system. The model does not calculate failures, network traffic, cost or the choice of regions.">
      <div className={styles.sizes} role="group" aria-label="Registered users">
        {SIZES.map(([users, label]) => (
          <button
            key={users}
            type="button"
            className="atlas-button"
            aria-pressed={users === input.users}
            onClick={() => setInput(withSize(input, users))}>
            {label}
            <span className={styles.unit}> users</span>
          </button>
        ))}
      </div>
      <Summary>{summarize(result)}</Summary>
      <Picture result={result} />
      <Reasons result={result} />
      <Bars limits={result.limits} />

      <Group legend="Assumptions about people" note="Change them and see if a simpler design is enough.">
        <Slider
          label="Users who are active on a day"
          value={input.activePct}
          range={LIMITS.activePct}
          text={`${input.activePct}%`}
          onChange={(activePct) => change({activePct})}
        />
        <NumberField
          label="Requests per active user per day"
          value={input.requests}
          range={LIMITS.requests}
          onChange={(requests) => change({requests})}
        />
        <NumberField
          label="Photos uploaded per active user per day"
          value={input.uploads}
          range={LIMITS.uploads}
          step={0.1}
          onChange={(uploads) => change({uploads})}
        />
        <NumberField
          label="Busiest moment compared with the average"
          value={input.peak}
          range={LIMITS.peak}
          step={0.5}
          hint="3 means three times the average."
          onChange={(peak) => change({peak})}
        />
      </Group>
      <Group legend="Assumptions about the program">
        <NumberField
          label="Size of one photo (MB)"
          value={input.photoMb}
          range={LIMITS.photoMb}
          step={0.05}
          onChange={(photoMb) => change({photoMb})}
        />
        <NumberField
          label="Database reads per request"
          value={input.queries}
          range={LIMITS.queries}
          onChange={(queries) => change({queries})}
        />
        <Slider
          label="Reads answered by the cache"
          value={input.cachePct}
          range={LIMITS.cachePct}
          text={`${input.cachePct}%`}
          hint="Counts from the third design on."
          onChange={(cachePct) => change({cachePct})}
        />
      </Group>
      <Group legend="Assumed limits of one machine" note="Measure these with a load test before you trust them.">
        <NumberField
          label="Application server: requests per second"
          value={input.serverPerS}
          range={LIMITS.serverPerS}
          step={10}
          onChange={(serverPerS) => change({serverPerS})}
        />
        <NumberField
          label="Disk of the first server (TB)"
          value={input.diskTb}
          range={LIMITS.diskTb}
          step={0.1}
          onChange={(diskTb) => change({diskTb})}
        />
        <NumberField
          label="Database: reads per second"
          value={input.readsPerS}
          range={LIMITS.readsPerS}
          step={100}
          onChange={(readsPerS) => change({readsPerS})}
        />
        <NumberField
          label="Database: writes per second"
          value={input.writesPerS}
          range={LIMITS.writesPerS}
          step={100}
          onChange={(writesPerS) => change({writesPerS})}
        />
        <NumberField
          label="Database: data on one machine (TB)"
          value={input.dbTb}
          range={LIMITS.dbTb}
          step={0.1}
          onChange={(dbTb) => change({dbTb})}
        />
      </Group>
      <p className={styles.reset}>
        <button
          type="button"
          className="atlas-button"
          disabled={!changed}
          onClick={() => setInput(withSize(DEFAULTS, input.users))}>
          Reset the assumptions
        </button>
      </p>
      <Load result={result} />
    </VisualFrame>
  );
}

function Picture({result: {design, parts}}: {result: Result}) {
  return (
    <div className={styles.picture}>
      <p className={styles.title}>
        Design {design}: {DESIGNS[design - 1]}
      </p>
      {ROWS.map(([row, label]) => {
        const shown = parts.filter((part) => part.row === row);
        return (
          shown.length > 0 && (
            <div key={row} className={styles.row}>
              <p>{label}</p>
              <ul>
                {shown.map((part) => (
                  <Box key={part.name} part={part} added={design > 1 && part.since === design} />
                ))}
              </ul>
            </div>
          )
        );
      })}
    </div>
  );
}

function Box({part: {name, count, why}, added}: {part: Part; added: boolean}) {
  return (
    <li data-added={added || undefined}>
      <strong>
        {name}
        {count > 1 && ` × ${count}`}
      </strong>
      {added && <span className={styles.new}>Added</span>}
      <span className={styles.why}>{why}</span>
    </li>
  );
}

function Reasons({result: {design, before, next}}: {result: Result}) {
  return (
    <ul>
      {before && (
        <li>
          <strong>Why not design {design - 1}?</strong> Its first limit is {LIMIT_WORDS[before.limit.id]}: it would need{' '}
          {percent(before.limit.use)} of what design {design - 1} can carry.
        </li>
      )}
      <li>
        <strong>What comes next?</strong>{' '}
        {next
          ? Number.isFinite(next.atUsers)
            ? `With the same habits, ${LIMIT_WORDS[next.limit.id]} reaches 70% of its limit at about ${people(next.atUsers)} users.`
            : 'Nothing in this model limits the design.'
          : 'More partitions. Each one adds room for writes and data, and work for the people who run it.'}
      </li>
    </ul>
  );
}

function Bars({limits}: {limits: Limit[]}) {
  return (
    <div className={styles.bars}>
      <p className={styles.title}>How full is each part at the peak? The dashed line is 70%, the most we plan for.</p>
      <ul>
        {limits.map(({id, name, load, max, unit, use}) => (
          <li key={id}>
            <span>
              {name}: <strong>{percent(use)}</strong>
            </span>
            <span className={styles.bar} aria-hidden="true">
              <span style={{width: `${Math.min(100, use * 100)}%`}} />
            </span>
            <span className={styles.why}>
              {unit === 'TB'
                ? `${storage(load)} of ${storage(max)} after a year`
                : `${short(load)} of ${short(max)} ${unit}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Load({result: {input, load}}: {result: Result}) {
  return (
    <Facts
      caption="How the load is calculated"
      rows={[
        ['Active users on a day', `${people(input.users)} × ${input.activePct}% = ${people(load.active)}`],
        [
          'Average requests per second',
          `${people(load.active)} × ${short(input.requests)} ÷ 86,400 = ${short(load.averagePerS)}`,
        ],
        ['Requests per second at the peak', `${short(load.averagePerS)} × ${input.peak} = ${short(load.peakPerS)}`],
        ['Uploads per second at the peak', short(load.uploadsPerS)],
        [
          'New photos in a year',
          `${people(load.active)} × ${input.uploads} × 365 × ${input.photoMb} MB = ${storage(load.photosTb)}`,
        ],
        ['New database data in a year, at 1 KB per photo', storage(load.dataTb)],
        ['Database writes per upload', WRITES_PER_UPLOAD],
      ]}
    />
  );
}
