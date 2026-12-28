/**
 * Places pods on a small cluster the way the Kubernetes scheduler does: filter out the nodes that cannot take the pod,
 * then score the rest. Scores follow the LeastAllocated and MostAllocated strategies with equal weights for CPU and
 * memory. Equal scores go to the first node, where Kubernetes would pick one at random.
 */

export type Scoring = 'spread' | 'pack';
export interface ClusterNode {
  name: string;
  zone: string;
  cpu: number;
  /** Memory in GiB. */
  memory: number;
  /** Already requested by pods of other applications. */
  otherCpu: number;
  otherMemory: number;
}
export interface Request {
  cpu: number;
  memory: number;
  /** The most that a zone may be ahead of the zone with the fewest pods. 0 means there is no rule. */
  maxSkew: number;
}
export interface Pod extends Request {
  id: number;
  /** The node it runs on. Undefined while it is pending. */
  node?: string;
}
export type Obstacle = 'cpu' | 'memory' | 'spread';
export interface Verdict {
  node: ClusterNode;
  /** CPU and memory requested on the node before the new pod. */
  cpu: number;
  memory: number;
  /** Pods of the application in the zone of the node, before the new pod. */
  inZone: number;
  /** Why the node was filtered out. Empty if it can take the pod. */
  obstacles: Obstacle[];
  /** 0 to 100, only for nodes that can take the pod. */
  score?: number;
}
export interface Decision {
  verdicts: Verdict[];
  /** The name of the best node, or undefined if the pod stays pending. */
  chosen?: string;
}

export const NODES: ClusterNode[] = [
  {name: 'A1', zone: 'A', cpu: 4, memory: 16, otherCpu: 1, otherMemory: 4},
  {name: 'A2', zone: 'A', cpu: 4, memory: 16, otherCpu: 2, otherMemory: 2},
  {name: 'B1', zone: 'B', cpu: 4, memory: 16, otherCpu: 1, otherMemory: 8},
  {name: 'C1', zone: 'C', cpu: 4, memory: 16, otherCpu: 3, otherMemory: 4},
];
export const LIMITS = {cpu: [0.5, 4], memory: [1, 16], pods: 16} as const;
export const DEFAULT_REQUEST: Request = {cpu: 1, memory: 2, maxSkew: 0};

/** The share of a node that is free (spread) or requested (pack) once the pod is on it, from 0 to 100. */
function scoreOf(node: ClusterNode, cpu: number, memory: number, scoring: Scoring): number {
  const part = (requested: number, capacity: number): number =>
    Math.floor(((scoring === 'spread' ? capacity - requested : requested) * 100) / capacity);
  return Math.floor((part(cpu, node.cpu) + part(memory, node.memory)) / 2);
}

export function decide(pods: Pod[], request: Request, scoring: Scoring, nodes: ClusterNode[] = NODES): Decision {
  const placed = pods.filter((pod) => pod.node !== undefined);
  const zoneOf = (pod: Pod): string | undefined => nodes.find((node) => node.name === pod.node)?.zone;
  const countIn = (zone: string): number => placed.filter((pod) => zoneOf(pod) === zone).length;
  const fewest = Math.min(...nodes.map((node) => countIn(node.zone)));

  const verdicts = nodes.map((node): Verdict => {
    const here = placed.filter((pod) => pod.node === node.name);
    const cpu = here.reduce((sum, pod) => sum + pod.cpu, node.otherCpu);
    const memory = here.reduce((sum, pod) => sum + pod.memory, node.otherMemory);
    const inZone = countIn(node.zone);
    const obstacles: Obstacle[] = [];
    if (cpu + request.cpu > node.cpu) obstacles.push('cpu');
    if (memory + request.memory > node.memory) obstacles.push('memory');
    // Like Kubernetes, check the spread rule only on nodes with enough room.
    if (!obstacles.length && request.maxSkew > 0 && inZone + 1 - fewest > request.maxSkew) obstacles.push('spread');
    const score = obstacles.length ? undefined : scoreOf(node, cpu + request.cpu, memory + request.memory, scoring);
    return {node, cpu, memory, inZone, obstacles, score};
  });

  let best: Verdict | undefined;
  for (const verdict of verdicts) {
    if (verdict.score !== undefined && (best?.score === undefined || verdict.score > best.score)) best = verdict;
  }
  return {verdicts, chosen: best?.node.name};
}

export function addPod(pods: Pod[], request: Request, scoring: Scoring): Pod[] {
  if (pods.length >= LIMITS.pods) return pods;
  const id = Math.max(0, ...pods.map((pod) => pod.id)) + 1;
  return [...pods, {...request, id, node: decide(pods, request, scoring).chosen}];
}

/** Removes a pod, then tries every pending pod again, oldest first. */
export function removePod(pods: Pod[], id: number, scoring: Scoring): Pod[] {
  let next = pods.filter((pod) => pod.id !== id);
  for (const waiting of next.filter((pod) => pod.node === undefined)) {
    const {chosen} = decide(next, waiting, scoring);
    next = next.map((pod) => (pod.id === waiting.id ? {...pod, node: chosen} : pod));
  }
  return next;
}

/** What nobody has requested yet, over all nodes. */
export function freeCpu(pods: Pod[], nodes: ClusterNode[] = NODES): number {
  const total = nodes.reduce((sum, node) => sum + node.cpu - node.otherCpu, 0);
  return pods.reduce((sum, pod) => (pod.node === undefined ? sum : sum - pod.cpu), total);
}

const OBSTACLES: Record<Obstacle, [string, string]> = {
  cpu: ['has too little free CPU', 'have too little free CPU'],
  memory: ['has too little free memory', 'have too little free memory'],
  spread: ['would break the zone rule', 'would break the zone rule'],
};

export function summarize({verdicts, chosen}: Decision): string {
  const passed = verdicts.filter((verdict) => !verdict.obstacles.length);
  const best = passed.find((verdict) => verdict.node.name === chosen);
  if (best) {
    return passed.length === 1
      ? `The next pod goes to ${chosen}, the only node that passes the filters.`
      : `The next pod goes to ${chosen}: ${passed.length} of ${verdicts.length} nodes pass, and it has the highest score, ${best.score}.`;
  }
  const reasons = (Object.keys(OBSTACLES) as Obstacle[]).flatMap((obstacle) => {
    const count = verdicts.filter((verdict) => verdict.obstacles.includes(obstacle)).length;
    return count ? [`${count} ${OBSTACLES[obstacle][count === 1 ? 0 : 1]}`] : [];
  });
  return `The next pod would stay pending. None of the ${verdicts.length} nodes passes: ${reasons.join(', ')}.`;
}
