import {useMemo, useState} from 'react';
import {
  addPod,
  decide,
  DEFAULT_REQUEST,
  freeCpu,
  LIMITS,
  removePod,
  summarize,
  type Obstacle,
  type Pod,
  type Request,
  type Scoring,
  type Verdict,
} from './models/pod-scheduler';
import {Choice, Group, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './PodScheduler.module.css';

const RULES: readonly (readonly [number, string])[] = [
  [0, 'No rule'],
  [1, 'Required, at most 1 ahead'],
  [2, 'Required, at most 2 ahead'],
];
const SCORINGS: readonly (readonly [Scoring, string])[] = [
  ['spread', 'Prefer the emptiest node (default)'],
  ['pack', 'Prefer the fullest node'],
];
const sizeOf = ({cpu, memory}: Request): string => `${cpu} CPU, ${memory} GiB`;

export default function PodScheduler() {
  const [pods, setPods] = useState<Pod[]>([]);
  const [request, setRequest] = useState<Request>(DEFAULT_REQUEST);
  const [scoring, setScoring] = useState<Scoring>('spread');
  const decision = useMemo(() => decide(pods, request, scoring), [pods, request, scoring]);
  const pending = pods.filter((pod) => pod.node === undefined);
  const full = pods.length >= LIMITS.pods;
  const change = (part: Partial<Request>): void => setRequest({...request, ...part});
  const remove = (id: number): void => setPods(removePod(pods, id, scoring));

  return (
    <VisualFrame
      title="Pod scheduler"
      objective="Predict which nodes are filtered out, which one wins, and when a pod has to wait."
      simplified="Only requests and one zone rule are checked, and only free room is scored. Real clusters add more filters and scores, and choose at random between equal scores. All pods you add belong to one application.">
      <Group legend="The next pod">
        <Slider
          label="CPU request"
          value={request.cpu}
          range={LIMITS.cpu}
          step={0.5}
          text={`${request.cpu} CPU`}
          onChange={(cpu) => change({cpu})}
        />
        <Slider
          label="Memory request"
          value={request.memory}
          range={LIMITS.memory}
          text={`${request.memory} GiB`}
          onChange={(memory) => change({memory})}
        />
        <Choice label="Zone rule" value={request.maxSkew} options={RULES} onChange={(maxSkew) => change({maxSkew})} />
        <Choice label="Scoring" value={scoring} options={SCORINGS} onChange={setScoring} />
      </Group>

      <div className={styles.actions}>
        <button
          type="button"
          className="atlas-button"
          data-primary
          disabled={full}
          onClick={() => setPods(addPod(pods, request, scoring))}>
          Add this pod
        </button>
        <button type="button" className="atlas-button" disabled={!pods.length} onClick={() => setPods([])}>
          Remove all pods
        </button>
      </div>
      <Summary>{summarize(decision)}</Summary>

      <p>
        In each bar, solid is already requested and striped is the next pod. Free CPU over all nodes: {freeCpu(pods)}.
      </p>
      <ul className={styles.nodes}>
        {decision.verdicts.map((verdict) => (
          <Node
            key={verdict.node.name}
            verdict={verdict}
            request={request}
            chosen={verdict.node.name === decision.chosen}
            pods={pods.filter((pod) => pod.node === verdict.node.name)}
            onRemove={remove}
          />
        ))}
      </ul>

      <div className={styles.pending}>
        <p>
          <strong>Pending:</strong> {pending.length ? 'waiting for a node that can take them.' : 'no pods.'}
        </p>
        <Pods pods={pending} onRemove={remove} />
      </div>
      {full && <p>That is enough pods for this small cluster. Remove some to go on.</p>}
    </VisualFrame>
  );
}

function explain(obstacle: Obstacle, {node, cpu, memory, inZone}: Verdict, request: Request): string {
  if (obstacle === 'cpu') return `needs ${request.cpu} CPU, ${node.cpu - cpu} free`;
  if (obstacle === 'memory') return `needs ${request.memory} GiB, ${node.memory - memory} free`;
  return `zone ${node.zone} would have ${inZone + 1}, more than ${request.maxSkew} ahead of the emptiest zone`;
}

function Node({
  verdict,
  request,
  chosen,
  pods,
  onRemove,
}: {
  verdict: Verdict;
  request: Request;
  chosen: boolean;
  pods: Pod[];
  onRemove: (id: number) => void;
}) {
  const {node, cpu, memory, obstacles, score} = verdict;
  const fits = !obstacles.length;
  return (
    <li className={styles.node} data-chosen={chosen || undefined}>
      <p className={styles.name}>
        Node {node.name} <span>in zone {node.zone}</span>
      </p>
      <p className={styles.verdict}>
        {fits ? (
          <strong>
            Score {score}
            {chosen && ', the next pod goes here'}
          </strong>
        ) : (
          <>
            <strong>Filtered out:</strong> {obstacles.map((o) => explain(o, verdict, request)).join('; ')}
          </>
        )}
      </p>
      <Meter label="CPU" used={cpu} next={fits ? request.cpu : 0} capacity={node.cpu} unit="CPU" />
      <Meter label="Memory" used={memory} next={fits ? request.memory : 0} capacity={node.memory} unit="GiB" />
      <Pods pods={pods} onRemove={onRemove} />
    </li>
  );
}

function Meter(props: {label: string; used: number; next: number; capacity: number; unit: string}) {
  const {label, used, next, capacity, unit} = props;
  return (
    <div className={styles.meter}>
      <span>
        {label}: {used} of {capacity} {unit} requested
      </span>
      <span className={styles.track} aria-hidden="true">
        <span style={{width: `${(used / capacity) * 100}%`}} />
        <span data-next style={{width: `${(next / capacity) * 100}%`}} />
      </span>
    </div>
  );
}

function Pods({pods, onRemove}: {pods: Pod[]; onRemove: (id: number) => void}) {
  if (!pods.length) return null;
  return (
    <ul className={styles.pods}>
      {pods.map((pod) => (
        <li key={pod.id}>
          Pod {pod.id} ({sizeOf(pod)}){' '}
          <button type="button" onClick={() => onRemove(pod.id)} aria-label={`Remove pod ${pod.id}`}>
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
