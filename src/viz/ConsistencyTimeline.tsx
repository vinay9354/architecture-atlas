import {useState, type CSSProperties} from 'react';
import Table from '@site/src/components/Table';
import {
  compute,
  DEFAULTS,
  LIMITS,
  N,
  NEW,
  NODE_NAMES,
  NODES,
  OLD,
  POLICIES,
  POLICY_NAMES,
  PRESETS,
  type Input,
  type Node,
  type Read,
  type Result,
} from './models/consistency';
import {Check, Choice, Group, NumberField, Presets, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './ConsistencyTimeline.module.css';

const COUNTS = ([1, 2, 3] as const).map((n) => [n as number, String(n)] as const);
const nodeOptions = NODES.map((node) => [node, NODE_NAMES[node]] as const);

export default function ConsistencyTimeline() {
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const result = compute(input);
  const quorum = input.policy === 'quorum';
  const change = (part: Partial<Input>): void => setInput({...input, ...part});
  const changeRead = (index: number, part: Partial<Input['reads'][number]>): void =>
    change({reads: input.reads.map((read, i) => (i === index ? {...read, ...part} : read))});

  return (
    <VisualFrame
      title="Consistency timeline"
      objective="Predict which reads see the latest write, and which fail when the network splits."
      simplified="There is one write, followers copy it after a fixed delay, and the leader never fails.">
      <Presets presets={PRESETS} value={input} onPick={setInput} />
      <Summary>{result.summary}</Summary>
      <Timeline result={result} />

      <Group legend="Who may answer a read">
        <Choice
          label="Read policy"
          value={input.policy}
          options={POLICIES.map((policy) => [policy, POLICY_NAMES[policy]] as const)}
          onChange={(policy) => change({policy})}
        />
        <Choice
          label="Who reads"
          value={input.reader}
          options={[
            ['writer', 'The client that wrote (it has the token)'],
            ['other', 'Another client (no token)'],
          ]}
          onChange={(reader) => change({reader})}
        />
        <Choice
          label="W: nodes that must have the write"
          value={input.w}
          options={COUNTS}
          disabled={!quorum}
          onChange={(w) => change({w})}
        />
        <Choice
          label="R: nodes each read asks"
          value={input.r}
          options={COUNTS}
          disabled={!quorum}
          onChange={(r) => change({r})}
        />
      </Group>
      <Group legend="Copying and network">
        <NumberField
          label="Follower 1 is behind by (ms)"
          value={input.lagF1Ms}
          range={LIMITS.lagMs}
          onChange={(lagF1Ms) => change({lagF1Ms})}
        />
        <NumberField
          label="Follower 2 is behind by (ms)"
          value={input.lagF2Ms}
          range={LIMITS.lagMs}
          onChange={(lagF2Ms) => change({lagF2Ms})}
        />
        <NumberField
          label="Cross-zone round trip (ms)"
          value={input.rttMs}
          range={LIMITS.rttMs}
          step={0.5}
          hint="AtlasMart assumes 1 to 2 ms. Between regions it is tens of ms."
          onChange={(rttMs) => change({rttMs})}
        />
        <Check
          label="Cut the client and Follower 1 off from the leader and Follower 2"
          value={input.partition}
          onChange={(partition) => change({partition})}
        />
        <NumberField
          label="Partition starts at (ms)"
          value={input.partitionAtMs}
          range={LIMITS.partitionAtMs}
          disabled={!input.partition}
          onChange={(partitionAtMs) => change({partitionAtMs})}
        />
      </Group>
      <Group
        legend="The four reads"
        note="“Any replica” uses the replica picked here, and “Read-your-writes” tries it first. Quorum reads ignore it and show the worst possible set of nodes.">
        {input.reads.map((read, i) => {
          const letter = result.reads[i]!.letter;
          return (
            <div key={letter} className={styles.read}>
              <NumberField
                label={`Read ${letter} at (ms)`}
                value={read.t}
                range={LIMITS.readMs}
                onChange={(t) => changeRead(i, {t})}
              />
              <Choice
                label={`Read ${letter} goes to`}
                value={read.replica}
                options={nodeOptions}
                onChange={(replica) => changeRead(i, {replica})}
              />
            </div>
          );
        })}
      </Group>

      <Answers result={result} />
    </VisualFrame>
  );
}

const answering = (read: Read): Node[] => (read.servedBy ? (read.servedBy.split('+') as Node[]) : []);

function Timeline({result}: {result: Result}) {
  const {input: s, applyTimes, reads} = result;
  const latest = Math.max(s.lagF1Ms, s.lagF2Ms, s.partition ? s.partitionAtMs : 0, ...reads.map((read) => read.t));
  const end = Math.max(1000, Math.ceil((latest * 1.1) / 100) * 100);
  const at = (ms: number): CSSProperties => ({left: `${(Math.min(ms, end) / end) * 100}%`});
  /** Keeps a label inside the picture: past the middle, it sits to the left of its point. */
  const side = (ms: number): 'before' | 'after' => (ms > end * 0.55 ? 'before' : 'after');
  const cut = s.partition && <span className={styles.cut} style={at(s.partitionAtMs)} />;

  const spoken = [
    `Timeline from 0 to ${end} ms. The leader gets the write of ${NEW} at 0 ms.`,
    ...(['F1', 'F2'] as const).map((node) =>
      Number.isFinite(applyTimes[node])
        ? `${NODE_NAMES[node]} has it at ${applyTimes[node]} ms.`
        : `${NODE_NAMES[node]} never gets it.`,
    ),
    ...reads.map((read) => `Read ${read.letter} at ${read.t} ms: ${read.value ?? 'no answer'}, ${read.status}.`),
  ].join(' ');

  return (
    <div className={styles.timeline}>
      <div className={styles.lanes} role="img" aria-label={spoken}>
        <p>Client</p>
        <div className={styles.lane}>
          {cut}
          {reads.map((read, i) => (
            <span
              key={read.letter}
              className={styles.ask}
              data-status={read.status}
              data-low={i % 2 === 1 || undefined}
              title={`Read ${read.letter} at ${read.t} ms: ${read.value ?? 'no answer'}, ${read.status}`}
              style={at(read.t)}>
              {read.letter}
            </span>
          ))}
        </div>
        {NODES.map((node) => {
          const applied = applyTimes[node];
          const arrives = Number.isFinite(applied);
          return (
            <div key={node} className={styles.row}>
              <p>{NODE_NAMES[node]}</p>
              <div className={styles.lane}>
                {node === 'F1' && cut}
                <span className={styles.old} />
                {arrives && <span className={styles.new} style={at(applied)} />}
                {arrives && (
                  <span className={styles.label} data-side={side(applied)} style={at(applied)}>
                    {node === 'L' ? `write ${NEW}` : `has it at ${applied} ms`}
                  </span>
                )}
                {!arrives && <span className={styles.label}>never gets the write</span>}
                {reads.map(
                  (read, i) =>
                    answering(read).includes(node) && (
                      <span
                        key={read.letter}
                        className={styles.answer}
                        data-low={i % 2 === 1 || undefined}
                        data-new={read.value === NEW || undefined}
                        title={`${NODE_NAMES[node]} answers read ${read.letter} with ${read.value}`}
                        style={at(read.t)}>
                        {read.letter}
                      </span>
                    ),
                )}
              </div>
            </div>
          );
        })}
        <p />
        <p className={styles.axis}>
          <span>0 ms</span>
          <span>{end / 2} ms</span>
          <span>{end} ms</span>
        </p>
      </div>
      <p className={styles.key}>
        A thin line means the node still has {OLD}, a thick line means it has {NEW}. A filled letter is an answer with
        the new date, an outlined one an answer with the old date, and a crossed-out letter a read that failed.
        {s.partition && ' Stripes show who is cut off.'}
      </p>
    </div>
  );
}

function Answers({result}: {result: Result}) {
  const {input: s, reads, pacelc} = result;
  return (
    <>
      <Table>
        <caption>What each read returned</caption>
        <thead>
          <tr>
            {['Read', 'At', 'Answered by', 'Returned', 'Result', 'Extra network'].map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {reads.map((read) => (
            <tr key={read.letter}>
              <th scope="row">{read.letter}</th>
              <td>{read.t} ms</td>
              <td>
                {answering(read)
                  .map((node) => NODE_NAMES[node])
                  .join(' + ') || 'nobody'}
                {read.servedBy && read.readSet && ' (worst case)'}
              </td>
              <td>{read.value ?? 'error'}</td>
              <td>
                {read.status}
                {read.backwards && ', went backwards'}
              </td>
              <td>{read.status === 'rejected' ? 'n/a' : `${read.extraMs} ms`}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <ul>
        {reads.map((read) => (
          <li key={read.letter}>
            <strong>Read {read.letter}:</strong>{' '}
            {read.note ||
              (read.status === 'fresh'
                ? 'The node asked had the write.'
                : 'The node asked did not have the write yet.')}
          </li>
        ))}
        {s.policy === 'quorum' && (
          <li>
            W + R = {s.w + s.r}, which is {result.quorumOverlap ? 'more than' : 'not more than'} the {N} nodes.{' '}
            {result.quorumOverlap
              ? 'Every set of nodes a read asks includes one that has the write, so an acknowledged write is always found.'
              : 'A read can ask only nodes that miss the write, so an acknowledged write can stay invisible.'}
          </li>
        )}
        <li>
          {result.acknowledged
            ? `The client hears that its write succeeded after ${result.writeLatencyMs} ms: ${s.rttMs} ms to the leader and back${result.ackMs > 0 ? `, and ${result.ackMs} ms until ${s.w} nodes have it` : ''}.`
            : `The client never hears that its write succeeded, because fewer than ${s.w} nodes get it.`}
        </li>
        <li>During a partition: {pacelc.partition}.</li>
        <li>The rest of the time: {pacelc.normal}.</li>
      </ul>
    </>
  );
}
