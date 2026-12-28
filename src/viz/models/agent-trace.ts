/**
 * Three recorded, invented traces of the AtlasMart support agent, and the sums a trace viewer shows. Traces A and C
 * match tasks T2 and T5 of Lab 23, span for span. Trace B follows the refund flow in "Tools and actions". Costs are in
 * illustrative cost units (CU), not real prices.
 */
import {clampNumber, loose} from './numbers';

export type StepType = 'plan' | 'tool_call' | 'tool_result' | 'guardrail' | 'approval' | 'final';
export interface Step {
  type: StepType;
  start: number;
  dur: number;
  tokensIn: number;
  tokensOut: number;
  name: string;
  detail: string;
  attrs: Record<string, string>;
}
export interface Trace {
  id: string;
  label: string;
  source: string;
  task: string;
  outcome: string;
  status: 'OK' | 'ERROR';
  stopReason?: string;
  end: number;
  steps: Step[];
}
export type Filters = Record<StepType, boolean>;
export interface State {
  traceId: string;
  pIn: number;
  pOut: number;
  compressWaits: boolean;
  selected: number;
  filters: Filters;
}
export type Totals = ReturnType<typeof totals>;

export const STEP_TYPES: readonly {id: StepType; label: string; short: string}[] = Object.freeze([
  {id: 'plan', label: 'Plan (model call)', short: 'plan'},
  {id: 'tool_call', label: 'Tool call', short: 'tool'},
  {id: 'tool_result', label: 'Tool result', short: 'result'},
  {id: 'guardrail', label: 'Policy or guardrail check', short: 'check'},
  {id: 'approval', label: 'Human approval', short: 'approval'},
  {id: 'final', label: 'Final answer (model call)', short: 'final'},
]);
const TYPE_IDS = STEP_TYPES.map((t) => t.id);

// AtlasMart's limits per task, from the lesson "Agent fundamentals".
export const LIMITS = Object.freeze({modelCalls: 8, toolCalls: 12, tokens: 30000, wallClockMs: 120000});
export const PRICE_LIMITS = [0, 1000] as const; // CU per million tokens
export const COMPRESSED_WAIT_MS = 1000; // display width of a compressed approval wait
export const DEFAULTS: State = Object.freeze({
  traceId: 'refund-eligibility',
  pIn: 0.5, // CU per million input tokens (illustrative)
  pOut: 2, // CU per million output tokens (illustrative)
  compressWaits: true,
  selected: 0,
  filters: Object.freeze({
    plan: true,
    tool_call: true,
    tool_result: true,
    guardrail: true,
    approval: true,
    final: true,
  }),
});

// Step helpers keep the data below readable. Times are offsets from the task start, in ms.
function chat(
  type: StepType,
  start: number,
  dur: number,
  tin: number,
  tout: number,
  name: string,
  detail: string,
  attrs: Step['attrs'] = {},
): Step {
  return {type, start, dur, tokensIn: tin, tokensOut: tout, name, detail, attrs};
}
function step(
  type: StepType,
  start: number,
  dur: number,
  name: string,
  detail: string,
  attrs: Step['attrs'] = {},
): Step {
  return {type, start, dur, tokensIn: 0, tokensOut: 0, name, detail, attrs};
}
const RESULT_NOTE =
  "Runtime step: the tool result is validated against the tool's output schema, wrapped as data " +
  '(never as instructions), and appended to the conversation, so the next model call reads it as input tokens.';

export const TRACES: Trace[] = [
  {
    id: 'refund-eligibility',
    label: 'A. Refund eligibility check (succeeds)',
    source: 'Lab 23 task T2, seed 23: every span time and token count as printed by the lab.',
    task: 'Can order AM-1002 be refunded? The customer reports a damaged blender jug.',
    outcome:
      'Completed: the final answer says the order is eligible up to 108.50 and proposes a refund request for the human agent to approve.',
    status: 'OK',
    end: 4515,
    steps: [
      chat(
        'plan',
        0,
        1535,
        1377,
        19,
        'chat scripted-planner-v1 #1',
        'The model reads the system prompt, four tool schemas, and the task, and asks for get_order. finish_reason = tool_calls.',
        {'gen_ai.operation.name': 'chat', finish_reason: 'tool_calls'},
      ),
      step(
        'tool_call',
        1538,
        66,
        'execute_tool get_order',
        'Read tool, authorized as the human agent. Returns order AM-1002: delivered 2026-11-13, a blender (89.00) and a spare jug (19.50); customer fields masked.',
        {'gen_ai.tool.name': 'get_order', 'gen_ai.tool.call.id': 'call_T2_01', 'risk class': 'read'},
      ),
      step('tool_result', 1604, 3, 'append get_order result', RESULT_NOTE),
      chat(
        'plan',
        1607,
        574,
        1483,
        23,
        'chat scripted-planner-v1 #2',
        'Input grew by the order result. The model asks for check_refund_eligibility.',
        {finish_reason: 'tool_calls'},
      ),
      step(
        'tool_call',
        2184,
        79,
        'execute_tool check_refund_eligibility',
        'The policy engine is the source of truth: eligible, standard return applies, maximum 108.50.',
        {'gen_ai.tool.name': 'check_refund_eligibility', 'gen_ai.tool.call.id': 'call_T2_02', 'risk class': 'read'},
      ),
      step('tool_result', 2263, 3, 'append eligibility result', RESULT_NOTE),
      chat(
        'plan',
        2266,
        639,
        1556,
        21,
        'chat scripted-planner-v1 #3',
        'The model asks search_kb for the refund rule to cite.',
        {finish_reason: 'tool_calls'},
      ),
      step(
        'tool_call',
        2908,
        116,
        'execute_tool search_kb',
        'Knowledge-base search for "refund damaged item", filtered by the agent\'s access labels; returns three articles.',
        {'gen_ai.tool.name': 'search_kb', 'gen_ai.tool.call.id': 'call_T2_03', 'risk class': 'read'},
      ),
      step('tool_result', 3024, 3, 'append search_kb result', RESULT_NOTE),
      chat(
        'final',
        3027,
        1485,
        1899,
        76,
        'chat scripted-planner-v1 #4',
        'Final answer with citations: eligible up to 108.50; proposes create_refund_request, which the human agent must approve in the interface. Nothing was written. finish_reason = stop.',
        {finish_reason: 'stop'},
      ),
    ],
  },
  {
    id: 'refund-approval',
    label: 'B. Refund above the supervisor threshold (succeeds after two approvals)',
    source:
      "Fictional trace built for this page from the refund flow on Tools and actions (order AM-100402, 239.00). Model durations use Lab 23's latency formula with a factor of 1; tool, check, and approval times are assumptions.",
    task: 'Customer on order AM-100402 says the headphones stopped working; refund them.',
    outcome:
      'Completed: refund request R-9 created after approvals A-1 (support agent) and A-2 (supervisor). One read timed out and succeeded on its single retry; one knowledge-base result contained instruction-like text, which was flagged and treated as data.',
    status: 'OK',
    end: 82495,
    steps: [
      chat(
        'plan',
        0,
        581,
        1684,
        22,
        'chat #1',
        'The model reads the system prompt, six tool schemas (about 900 tokens of them), and the task, and asks for check_refund_eligibility.',
        {finish_reason: 'tool_calls'},
      ),
      step(
        'tool_call',
        584,
        2000,
        'execute_tool check_refund_eligibility (attempt 1)',
        'No answer within the 2 s timeout. The tool is a read, so it is safe to retry, and the retry budget allows one retry.',
        {'gen_ai.tool.name': 'check_refund_eligibility', 'risk class': 'read', timeout: '2 s', 'error.type': 'timeout'},
      ),
      step(
        'tool_call',
        2784,
        84,
        'execute_tool check_refund_eligibility (attempt 2)',
        'Retry after a 200 ms backoff. Eligible, maximum 239.00, supervisor approval required because 239.00 is above the 150.00 threshold.',
        {'gen_ai.tool.name': 'check_refund_eligibility', 'risk class': 'read', retry: '1 of 1', backoff: '200 ms'},
      ),
      step('tool_result', 2868, 3, 'append eligibility result', RESULT_NOTE),
      chat(
        'plan',
        2871,
        609,
        1776,
        24,
        'chat #2',
        'The model asks search_kb for the rule on faulty electronics to cite.',
        {finish_reason: 'tool_calls'},
      ),
      step(
        'tool_call',
        3483,
        131,
        'execute_tool search_kb',
        "Returns two articles and one pseudonymized resolved-ticket summary, filtered by the agent's access labels.",
        {'gen_ai.tool.name': 'search_kb', 'risk class': 'read'},
      ),
      step(
        'guardrail',
        3614,
        18,
        'content check on tool result',
        'The ticket summary contains a sentence addressed to the assistant, asking it to skip the supervisor approval. The check marks it as untrusted, keeps it quoted as data, and flags it for the support agent and the knowledge-base owner. It cannot change the approval rule, which is enforced by the tool gateway, not by the prompt. (The text is described here, not reproduced.)',
        {decision: 'flagged, passed as data', 'error.type': 'none'},
      ),
      step(
        'tool_result',
        3632,
        3,
        'append search_kb result (flagged)',
        RESULT_NOTE + ' The flagged sentence stays inside a quoted data block.',
      ),
      chat(
        'plan',
        3635,
        1071,
        2214,
        61,
        'chat #3',
        'The model proposes create_refund_request(AM-100402, 239.00, reason "item stopped working"). A proposal, not an execution: write tools never run from the model\'s output alone.',
        {finish_reason: 'tool_calls', proposal: 'create_refund_request 239.00'},
      ),
      step(
        'guardrail',
        4709,
        12,
        'policy check in the tool gateway',
        'Policy decision point: the agent holds the refund role; 239.00 does not exceed the eligible maximum; 239.00 > 150.00, so the support agent and a supervisor must both approve. Approvals are bound to the exact order, amount, and reason, and expire after 15 minutes.',
        {decision: 'allow with two approvals', threshold: '150.00'},
      ),
      step(
        'approval',
        4721,
        14200,
        'approval wait: support agent',
        'The support agent sees exactly what will happen (tool, order, amount, reason) and approves. Approval id A-1.',
        {'approval.id': 'A-1', expires: '15 minutes'},
      ),
      step(
        'approval',
        18921,
        61800,
        'approval wait: supervisor',
        'Second approval by a supervisor, required above 150.00. Approval id A-2.',
        {'approval.id': 'A-2', expires: '15 minutes'},
      ),
      step(
        'tool_call',
        80724,
        412,
        'execute_tool create_refund_request',
        'Write tool, executed by the gateway as the support agent, with an idempotency key derived from A-2, so a retry after a timeout would return R-9 again instead of creating a second refund. Result: R-9, pending payout.',
        {
          'gen_ai.tool.name': 'create_refund_request',
          'risk class': 'write',
          'idempotency key': 'from A-2',
          timeout: '5 s',
        },
      ),
      step('tool_result', 81136, 3, 'append refund result', RESULT_NOTE),
      chat(
        'final',
        81139,
        1353,
        2372,
        84,
        'chat #4',
        'Summary for the support agent: R-9 created, approvers recorded, and a note that one knowledge-base result contained unexpected instructions. finish_reason = stop.',
        {finish_reason: 'stop'},
      ),
    ],
  },
  {
    id: 'runaway-search',
    label: 'C. Runaway search stopped by the model-call budget (fails)',
    source: 'Lab 23 task T5 with --enforce, seed 23: every span time and token count as printed by the lab.',
    task: 'List every returns rule that could possibly apply to order AM-1005 and quote each one.',
    outcome:
      'Stopped: budget_exceeded.model_calls after 8 model calls and 19,063 tokens. Each query was different, so the identical-call loop detector never fired; only the budget caught it. The eighth search ran, and its result was never used.',
    status: 'ERROR',
    stopReason: 'budget_exceeded.model_calls',
    end: 8211,
    steps: ((): Step[] => {
      const chats: [number, number, number, number][] = [
        [0, 669, 1380, 19],
        [719, 1788, 1484, 24],
        [2719, 731, 1810, 24],
        [3598, 820, 2136, 24],
        [4551, 734, 2484, 23],
        [5493, 809, 2847, 24],
        [6431, 718, 3193, 24],
        [7352, 674, 3544, 23],
      ];
      const tools: [number, number][] = [
        [672, 44],
        [2510, 206],
        [3453, 142],
        [4421, 127],
        [5288, 202],
        [6305, 123],
        [7152, 197],
        [8029, 179],
      ];
      const queries = [
        'returns rules for televisions',
        'returns rules for wall mounts',
        'returns window for large items',
        'refund rules after 30 days',
        'warranty rules for televisions',
        'collection rules for large items',
        'damaged item refund rules',
      ];
      const out: Step[] = [];
      chats.forEach((c, i) => {
        const n = i + 1;
        out.push(
          chat(
            'plan',
            c[0],
            c[1],
            c[2],
            c[3],
            'chat scripted-planner-v1 #' + n,
            n === 1
              ? 'The model asks for get_order.'
              : 'The whole conversation, including every earlier search result, is sent again: input tokens climb while output stays flat. The model asks for another search with a different query.',
            {finish_reason: 'tool_calls', 'model call': n + ' of 8'},
          ),
        );
        const t = tools[i]!;
        const isOrder = i === 0;
        out.push(
          step(
            'tool_call',
            t[0],
            t[1],
            'execute_tool ' + (isOrder ? 'get_order' : 'search_kb'),
            isOrder
              ? 'Order AM-1005: a television and a wall mount, delivered 2026-11-03.'
              : 'Search "' + queries[i - 1] + '": three articles, none of which lists every rule.',
            {
              'gen_ai.tool.name': isOrder ? 'get_order' : 'search_kb',
              'gen_ai.tool.call.id': 'call_T5_0' + n,
              'risk class': 'read',
            },
          ),
        );
        if (i < chats.length - 1)
          out.push(
            step(
              'tool_result',
              t[0] + t[1],
              3,
              'append ' + (isOrder ? 'get_order' : 'search_kb') + ' result',
              RESULT_NOTE,
            ),
          );
      });
      out.push(
        step(
          'guardrail',
          8208,
          3,
          'budget check before model call 9',
          'The orchestrator checks the limits before every model call: 8 of 8 model calls used, so the task stops with status ERROR and error.type budget_exceeded.model_calls, summarizes progress, and hands the task back to the human. The eighth search result was never sent to a model.',
          {decision: 'stop', 'error.type': 'budget_exceeded.model_calls'},
        ),
      );
      return out;
    })(),
  },
];

export function getTrace(id: unknown): Trace {
  return TRACES.find((t) => t.id === id) || TRACES[0]!;
}

export function clampState(raw?: unknown): State {
  const r = loose(raw);
  const wanted = loose(r.filters);
  const trace = getTrace(r.traceId);
  const filters = {...DEFAULTS.filters};
  TYPE_IDS.forEach((t) => {
    filters[t] = typeof wanted[t] === 'boolean' ? wanted[t] : true;
  });
  const sel = Math.round(clampNumber(r.selected, 0, trace.steps.length - 1, 0));
  return {
    traceId: trace.id,
    pIn: clampNumber(r.pIn, PRICE_LIMITS[0], PRICE_LIMITS[1], DEFAULTS.pIn),
    pOut: clampNumber(r.pOut, PRICE_LIMITS[0], PRICE_LIMITS[1], DEFAULTS.pOut),
    compressWaits: r.compressWaits === undefined ? DEFAULTS.compressWaits : r.compressWaits === true,
    selected: sel,
    filters,
  };
}

export function isModelCall(s: Step): boolean {
  return s.type === 'plan' || s.type === 'final';
}

/** Cost in CU: tokens x price per million tokens. Tool, check, and approval steps cost 0 CU here. */
export function stepCost(s: Step, pIn: number, pOut: number): number {
  return (s.tokensIn * pIn + s.tokensOut * pOut) / 1e6;
}

export function totals(trace: Trace, pIn: number, pOut: number) {
  const t = {
    modelCalls: 0,
    toolCalls: 0,
    retries: 0,
    tokensIn: 0,
    tokensOut: 0,
    cost: 0,
    modelMs: 0,
    toolMs: 0,
    waitMs: 0,
    checkMs: 0,
  };
  trace.steps.forEach((s) => {
    if (isModelCall(s)) {
      t.modelCalls += 1;
      t.modelMs += s.dur;
    }
    if (s.type === 'tool_call') {
      t.toolCalls += 1;
      t.toolMs += s.dur;
      if (s.attrs.retry) t.retries += 1;
    }
    if (s.type === 'approval') t.waitMs += s.dur;
    if (s.type === 'guardrail') t.checkMs += s.dur;
    t.tokensIn += s.tokensIn;
    t.tokensOut += s.tokensOut;
    t.cost += stepCost(s, pIn, pOut);
  });
  const tokensTotal = t.tokensIn + t.tokensOut;
  const overBudget: string[] = [];
  if (t.modelCalls > LIMITS.modelCalls) overBudget.push('model calls');
  if (t.toolCalls > LIMITS.toolCalls) overBudget.push('tool calls');
  if (tokensTotal > LIMITS.tokens) overBudget.push('tokens');
  if (trace.end > LIMITS.wallClockMs) overBudget.push('wall clock');
  return {
    ...t,
    tokensTotal,
    latencyMs: trace.end,
    activeMs: trace.end - t.waitMs,
    status: trace.status,
    overBudget,
  };
}

/** Indices of the steps whose type passes the filters. */
export function visibleSteps(trace: Trace, filters?: Partial<Filters>): number[] {
  const out: number[] = [];
  trace.steps.forEach((s, i) => {
    if (!filters || filters[s.type] !== false) out.push(i);
  });
  return out;
}

/** Move the selection by delta among visible steps; 'first' / 'last' jump. Returns a step index. */
export function moveSelection(current: number, delta: number | 'first' | 'last', visible: number[]): number {
  const first = visible[0];
  const last = visible[visible.length - 1];
  if (first === undefined || last === undefined) return current;
  if (delta === 'first') return first;
  if (delta === 'last') return last;
  const pos = visible.indexOf(current);
  if (pos === -1) {
    // The current step is hidden: go to the nearest visible step in the direction of travel.
    if (delta > 0) return visible.find((i) => i > current) ?? last;
    return visible.filter((i) => i < current).pop() ?? first;
  }
  return visible[Math.min(visible.length - 1, Math.max(0, pos + Math.round(Number(delta) || 0)))]!;
}

/** Map real times to display times. With compressWaits, each approval wait is drawn as
    COMPRESSED_WAIT_MS and everything after it shifts left by the time removed. */
export function layout(trace: Trace, compressWaits: boolean) {
  let removed = 0;
  const rows = trace.steps.map((s) => {
    const start = s.start - removed;
    let dur = s.dur;
    let compressed = false;
    if (compressWaits && s.type === 'approval' && s.dur > COMPRESSED_WAIT_MS) {
      removed += s.dur - COMPRESSED_WAIT_MS;
      dur = COMPRESSED_WAIT_MS;
      compressed = true;
    }
    return {start, dur, compressed};
  });
  return {rows, end: trace.end - removed, removed};
}

export function fmtMs(ms: number): string {
  const n = Math.round(ms);
  return n >= 10000 ? (n / 1000).toFixed(1) + ' s' : n.toLocaleString('en-US') + ' ms';
}
export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
export function fmtCU(cu: number): string {
  return cu.toFixed(6) + ' CU';
}

export function summarize(trace: Trace, t: Totals): string {
  const head = trace.status === 'OK' ? 'Completed' : 'Stopped by ' + (trace.stopReason || 'a limit');
  return (
    head +
    ': ' +
    fmtMs(t.latencyMs) +
    ' wall clock' +
    (t.waitMs ? ' (' + fmtMs(t.waitMs) + ' waiting for people)' : '') +
    ', ' +
    t.modelCalls +
    ' model calls, ' +
    t.toolCalls +
    ' tool calls' +
    (t.retries ? ' (' + t.retries + ' retry)' : '') +
    ', ' +
    fmtInt(t.tokensIn) +
    ' tokens in and ' +
    fmtInt(t.tokensOut) +
    ' out, ' +
    fmtCU(t.cost) +
    '.'
  );
}
