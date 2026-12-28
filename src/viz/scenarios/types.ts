/** The data behind a flow player. The step text is also the text version of the visual. */
export interface FlowNode {
  id: string;
  name: string;
  x: number;
  y: number;
}
export interface FlowNodeState {
  look?: 'leader' | 'candidate' | 'follower' | 'down' | 'server' | 'client';
  detail?: string;
  log?: {text: string; committed: boolean}[];
}
export interface FlowMessage {
  from: string;
  to: string;
  label: string;
}
export interface FlowStep {
  title: string;
  text: string;
  /** Changes at this step. Anything not named stays as it was. */
  nodes?: Record<string, FlowNodeState>;
  messages?: FlowMessage[];
}
export interface FlowScenario {
  title: string;
  /** What the reader should be able to explain afterwards. */
  objective: string;
  /** What the visual leaves out. */
  simplified: string;
  width: number;
  height: number;
  nodes: FlowNode[];
  steps: FlowStep[];
}

/** Applies the changes of every step up to and including `index`. */
export function nodesAt(scenario: FlowScenario, index: number): (FlowNode & FlowNodeState)[] {
  return scenario.nodes.map((node) =>
    scenario.steps
      .slice(0, index + 1)
      .reduce<FlowNode & FlowNodeState>((state, step) => ({...state, ...step.nodes?.[node.id]}), {...node}),
  );
}
