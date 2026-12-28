import {useMemo, useState} from 'react';
import {
  DEFAULTS,
  LIMITS,
  POLICIES,
  POLICY_NAMES,
  PRESETS,
  RUN_S,
  simulate,
  summarize,
  time,
  type Condition,
  type Input,
  type Policy,
  type Result,
} from './models/load-balancer';
import {Choice, Group, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './LoadBalancer.module.css';

const CONDITIONS: readonly (readonly [Condition, string])[] = [
  ['healthy', 'Healthy'],
  ['slow', 'Slow'],
  ['failing', 'Fails fast'],
];

export default function LoadBalancer() {
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const [policy, setPolicy] = useState<Policy>('round-robin');
  const result = useMemo(() => simulate(input), [input]);
  const change = (part: Partial<Input>): void => setInput({...input, ...part});

  return (
    <VisualFrame
      title="Load balancer simulator"
      objective="See where requests go, and what users feel, when one server is not like the others."
      simplified="Each server handles one request at a time. There is one load balancer, it knows its open requests exactly, and it has no health checks, timeouts or retries.">
      <Presets presets={PRESETS} value={input} onPick={setInput} />
      <Choice
        label="How the load balancer chooses"
        value={policy}
        options={POLICIES.map((p) => [p, POLICY_NAMES[p]] as const)}
        onChange={setPolicy}
      />
      <div className={styles.summary}>
        <Summary>{summarize(result, policy)}</Summary>
      </div>
      <Servers result={result} policy={policy} />
      <Comparison result={result} policy={policy} />

      <Group legend="Change the situation">
        <Choice
          label="Server 1 is"
          value={input.condition}
          options={CONDITIONS}
          onChange={(condition) => change({condition})}
        />
        <Slider
          label="Slow means"
          value={input.slowdown}
          range={LIMITS.slowdown}
          text={`${input.slowdown} times as long`}
          disabled={input.condition !== 'slow'}
          onChange={(slowdown) => change({slowdown})}
        />
        <Slider
          label="Load"
          value={input.loadPct}
          range={LIMITS.loadPct}
          step={5}
          text={`${input.loadPct}%`}
          hint="Share of what all servers could handle if they were healthy."
          onChange={(loadPct) => change({loadPct})}
        />
        <Slider
          label="Servers"
          value={input.servers}
          range={LIMITS.servers}
          onChange={(servers) => change({servers})}
        />
      </Group>
    </VisualFrame>
  );
}

function Servers({result: {input, policies}, policy}: {result: Result; policy: Policy}) {
  const {servers} = policies.find((r) => r.policy === policy)!;
  // One scale for every policy, so that the bars can be compared after a change of policy.
  const every = policies.flatMap((r) => r.servers);
  const mostRequests = Math.max(...every.map((s) => s.requests));
  const mostInFlight = Math.max(...every.map((s) => s.mostInFlight));
  const note = input.condition === 'slow' ? ' (slow)' : input.condition === 'failing' ? ' (fails fast)' : '';
  return (
    <div className={styles.servers}>
      <p>
        <strong>{POLICY_NAMES[policy]}</strong>, {RUN_S} simulated seconds. Upper bar: requests sent to the server.
        Lower, striped bar: its longest line, counting the request being handled.
      </p>
      <ul>
        {servers.map((server, i) => (
          <li key={i}>
            <span className={styles.name}>
              Server {i + 1}
              {i === 0 && note}
            </span>
            <Bar share={server.requests / mostRequests} text={`${server.requests} requests`} />
            <Bar striped share={server.mostInFlight / mostInFlight} text={`longest line ${server.mostInFlight}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bar({share, text, striped}: {share: number; text: string; striped?: boolean}) {
  return (
    <span className={styles.row}>
      <span className={styles.track}>
        <span className={styles.bar} data-striped={striped || undefined} style={{width: `${share * 100}%`}} />
      </span>
      <span className={styles.value}>{text}</span>
    </span>
  );
}

function Comparison({result: {policies}, policy}: {result: Result; policy: Policy}) {
  return (
    <div className="atlas-table" tabIndex={0} role="group" aria-label="Table">
      <table>
        <caption>The same requests with each way of choosing</caption>
        <thead>
          <tr>
            <th scope="col">Policy</th>
            <th scope="col">Median time</th>
            <th scope="col">Slowest 1% from</th>
            <th scope="col">Errors</th>
          </tr>
        </thead>
        <tbody>
          {policies.map((r) => (
            <tr key={r.policy} className={r.policy === policy ? styles.current : undefined}>
              <th scope="row">
                {POLICY_NAMES[r.policy]}
                {r.policy === policy && ' (shown above)'}
              </th>
              <td>{time(r.medianMs)}</td>
              <td>{time(r.p99Ms)}</td>
              <td>{Math.round((r.errors / r.requests) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
