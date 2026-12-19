/* Agent trace viewer - Architecture Atlas interactive visualization. Simulated data only; runs
   entirely in the browser; sends nothing anywhere. Model: pure functions below, tested in
   tests/interactive/agent-trace-viewer.test.js.

   Three pre-recorded, fictional traces of the AtlasMart support agent assistant. Traces A and C
   reproduce Lab 23's tasks T2 and T5 (the latter with --enforce) span for span; trace B follows the
   refund-with-two-approvals flow on the Tools and actions page. Costs use illustrative rates in
   cost units (CU), not real prices. */
(function (root) {
  'use strict';

  const STEP_TYPES = Object.freeze([
    { id: 'plan', label: 'Plan (model call)', short: 'plan' },
    { id: 'tool_call', label: 'Tool call', short: 'tool' },
    { id: 'tool_result', label: 'Tool result', short: 'result' },
    { id: 'guardrail', label: 'Policy or guardrail check', short: 'check' },
    { id: 'approval', label: 'Human approval', short: 'approval' },
    { id: 'final', label: 'Final answer (model call)', short: 'final' }
  ]);
  const TYPE_IDS = STEP_TYPES.map(function (t) { return t.id; });

  // AtlasMart Phase 7B limits per task (agent-fundamentals, agent-components-and-runtime).
  const LIMITS = Object.freeze({ modelCalls: 8, toolCalls: 12, tokens: 30000, wallClockMs: 120000 });
  const PRICE_LIMITS = Object.freeze([0, 1000]); // CU per million tokens
  const COMPRESSED_WAIT_MS = 1000;               // display width of a compressed approval wait
  const DEFAULTS = Object.freeze({
    traceId: 'refund-eligibility',
    pIn: 0.5,          // CU per million input tokens (illustrative)
    pOut: 2,           // CU per million output tokens (illustrative)
    compressWaits: true,
    selected: 0,
    filters: Object.freeze({ plan: true, tool_call: true, tool_result: true, guardrail: true, approval: true, final: true })
  });

  // Step helpers keep the data below readable. Times are offsets from the task start, in ms.
  function chat(type, start, dur, tin, tout, name, detail, attrs) {
    return { type: type, start: start, dur: dur, tokensIn: tin, tokensOut: tout, name: name, detail: detail, attrs: attrs || {} };
  }
  function step(type, start, dur, name, detail, attrs) {
    return { type: type, start: start, dur: dur, tokensIn: 0, tokensOut: 0, name: name, detail: detail, attrs: attrs || {} };
  }
  const RESULT_NOTE = 'Runtime step: the tool result is validated against the tool\'s output schema, wrapped as data ' +
    '(never as instructions), and appended to the conversation, so the next model call reads it as input tokens.';

  const TRACES = [
    {
      id: 'refund-eligibility',
      label: 'A. Refund eligibility check (succeeds)',
      source: 'Lab 23 task T2, seed 23: every span time and token count as printed by the lab.',
      task: 'Can order AM-1002 be refunded? The customer reports a damaged blender jug.',
      outcome: 'Completed: the final answer says the order is eligible up to 108.50 and proposes a refund request for the human agent to approve.',
      status: 'OK',
      end: 4515,
      steps: [
        chat('plan', 0, 1535, 1377, 19, 'chat scripted-planner-v1 #1', 'The model reads the system prompt, four tool schemas, and the task, and asks for get_order. finish_reason = tool_calls.', { 'gen_ai.operation.name': 'chat', 'finish_reason': 'tool_calls' }),
        step('tool_call', 1538, 66, 'execute_tool get_order', 'Read tool, authorized as the human agent. Returns order AM-1002: delivered 2026-11-13, a blender (89.00) and a spare jug (19.50); customer fields masked.', { 'gen_ai.tool.name': 'get_order', 'gen_ai.tool.call.id': 'call_T2_01', 'risk class': 'read' }),
        step('tool_result', 1604, 3, 'append get_order result', RESULT_NOTE),
        chat('plan', 1607, 574, 1483, 23, 'chat scripted-planner-v1 #2', 'Input grew by the order result. The model asks for check_refund_eligibility.', { 'finish_reason': 'tool_calls' }),
        step('tool_call', 2184, 79, 'execute_tool check_refund_eligibility', 'The policy engine is the source of truth: eligible, standard return applies, maximum 108.50.', { 'gen_ai.tool.name': 'check_refund_eligibility', 'gen_ai.tool.call.id': 'call_T2_02', 'risk class': 'read' }),
        step('tool_result', 2263, 3, 'append eligibility result', RESULT_NOTE),
        chat('plan', 2266, 639, 1556, 21, 'chat scripted-planner-v1 #3', 'The model asks search_kb for the refund rule to cite.', { 'finish_reason': 'tool_calls' }),
        step('tool_call', 2908, 116, 'execute_tool search_kb', 'Knowledge-base search for "refund damaged item", filtered by the agent\'s access labels; returns three articles.', { 'gen_ai.tool.name': 'search_kb', 'gen_ai.tool.call.id': 'call_T2_03', 'risk class': 'read' }),
        step('tool_result', 3024, 3, 'append search_kb result', RESULT_NOTE),
        chat('final', 3027, 1485, 1899, 76, 'chat scripted-planner-v1 #4', 'Final answer with citations: eligible up to 108.50; proposes create_refund_request, which the human agent must approve in the interface. Nothing was written. finish_reason = stop.', { 'finish_reason': 'stop' })
      ]
    },
    {
      id: 'refund-approval',
      label: 'B. Refund above the supervisor threshold (succeeds after two approvals)',
      source: 'Fictional trace built for this page from the refund flow on Tools and actions (order AM-100402, 239.00). Model durations use Lab 23\'s latency formula with a factor of 1; tool, check, and approval times are assumptions.',
      task: 'Customer on order AM-100402 says the headphones stopped working; refund them.',
      outcome: 'Completed: refund request R-9 created after approvals A-1 (support agent) and A-2 (supervisor). One read timed out and succeeded on its single retry; one knowledge-base result contained instruction-like text, which was flagged and treated as data.',
      status: 'OK',
      end: 82495,
      steps: [
        chat('plan', 0, 581, 1684, 22, 'chat #1', 'The model reads the system prompt, six tool schemas (about 900 tokens of them), and the task, and asks for check_refund_eligibility.', { 'finish_reason': 'tool_calls' }),
        step('tool_call', 584, 2000, 'execute_tool check_refund_eligibility (attempt 1)', 'No answer within the 2 s timeout. The tool is a read, so it is safe to retry, and the retry budget allows one retry.', { 'gen_ai.tool.name': 'check_refund_eligibility', 'risk class': 'read', 'timeout': '2 s', 'error.type': 'timeout' }),
        step('tool_call', 2784, 84, 'execute_tool check_refund_eligibility (attempt 2)', 'Retry after a 200 ms backoff. Eligible, maximum 239.00, supervisor approval required because 239.00 is above the 150.00 threshold.', { 'gen_ai.tool.name': 'check_refund_eligibility', 'risk class': 'read', 'retry': '1 of 1', 'backoff': '200 ms' }),
        step('tool_result', 2868, 3, 'append eligibility result', RESULT_NOTE),
        chat('plan', 2871, 609, 1776, 24, 'chat #2', 'The model asks search_kb for the rule on faulty electronics to cite.', { 'finish_reason': 'tool_calls' }),
        step('tool_call', 3483, 131, 'execute_tool search_kb', 'Returns two articles and one pseudonymized resolved-ticket summary, filtered by the agent\'s access labels.', { 'gen_ai.tool.name': 'search_kb', 'risk class': 'read' }),
        step('guardrail', 3614, 18, 'content check on tool result', 'The ticket summary contains a sentence addressed to the assistant, asking it to skip the supervisor approval. The check marks it as untrusted, keeps it quoted as data, and flags it for the support agent and the knowledge-base owner. It cannot change the approval rule, which is enforced by the tool gateway, not by the prompt. (The text is described here, not reproduced.)', { 'decision': 'flagged, passed as data', 'error.type': 'none' }),
        step('tool_result', 3632, 3, 'append search_kb result (flagged)', RESULT_NOTE + ' The flagged sentence stays inside a quoted data block.'),
        chat('plan', 3635, 1071, 2214, 61, 'chat #3', 'The model proposes create_refund_request(AM-100402, 239.00, reason "item stopped working"). A proposal, not an execution: write tools never run from the model\'s output alone.', { 'finish_reason': 'tool_calls', 'proposal': 'create_refund_request 239.00' }),
        step('guardrail', 4709, 12, 'policy check in the tool gateway', 'Policy decision point: the agent holds the refund role; 239.00 does not exceed the eligible maximum; 239.00 > 150.00, so the support agent and a supervisor must both approve. Approvals are bound to the exact order, amount, and reason, and expire after 15 minutes.', { 'decision': 'allow with two approvals', 'threshold': '150.00' }),
        step('approval', 4721, 14200, 'approval wait: support agent', 'The support agent sees exactly what will happen (tool, order, amount, reason) and approves. Approval id A-1.', { 'approval.id': 'A-1', 'expires': '15 minutes' }),
        step('approval', 18921, 61800, 'approval wait: supervisor', 'Second approval by a supervisor, required above 150.00. Approval id A-2.', { 'approval.id': 'A-2', 'expires': '15 minutes' }),
        step('tool_call', 80724, 412, 'execute_tool create_refund_request', 'Write tool, executed by the gateway as the support agent, with an idempotency key derived from A-2, so a retry after a timeout would return R-9 again instead of creating a second refund. Result: R-9, pending payout.', { 'gen_ai.tool.name': 'create_refund_request', 'risk class': 'write', 'idempotency key': 'from A-2', 'timeout': '5 s' }),
        step('tool_result', 81136, 3, 'append refund result', RESULT_NOTE),
        chat('final', 81139, 1353, 2372, 84, 'chat #4', 'Summary for the support agent: R-9 created, approvers recorded, and a note that one knowledge-base result contained unexpected instructions. finish_reason = stop.', { 'finish_reason': 'stop' })
      ]
    },
    {
      id: 'runaway-search',
      label: 'C. Runaway search stopped by the model-call budget (fails)',
      source: 'Lab 23 task T5 with --enforce, seed 23: every span time and token count as printed by the lab.',
      task: 'List every returns rule that could possibly apply to order AM-1005 and quote each one.',
      outcome: 'Stopped: budget_exceeded.model_calls after 8 model calls and 19,063 tokens. Each query was different, so the identical-call loop detector never fired; only the budget caught it. The eighth search ran, and its result was never used.',
      status: 'ERROR',
      stopReason: 'budget_exceeded.model_calls',
      end: 8211,
      steps: (function () {
        const chats = [[0, 669, 1380, 19], [719, 1788, 1484, 24], [2719, 731, 1810, 24], [3598, 820, 2136, 24],
          [4551, 734, 2484, 23], [5493, 809, 2847, 24], [6431, 718, 3193, 24], [7352, 674, 3544, 23]];
        const tools = [[672, 44], [2510, 206], [3453, 142], [4421, 127], [5288, 202], [6305, 123], [7152, 197], [8029, 179]];
        const queries = ['returns rules for televisions', 'returns rules for wall mounts', 'returns window for large items',
          'refund rules after 30 days', 'warranty rules for televisions', 'collection rules for large items', 'damaged item refund rules'];
        const out = [];
        chats.forEach(function (c, i) {
          const n = i + 1;
          out.push(chat('plan', c[0], c[1], c[2], c[3], 'chat scripted-planner-v1 #' + n,
            n === 1 ? 'The model asks for get_order.'
              : 'The whole conversation, including every earlier search result, is sent again: input tokens climb while output stays flat. The model asks for another search with a different query.',
            { 'finish_reason': 'tool_calls', 'model call': n + ' of 8' }));
          const t = tools[i];
          const isOrder = i === 0;
          out.push(step('tool_call', t[0], t[1], 'execute_tool ' + (isOrder ? 'get_order' : 'search_kb'),
            isOrder ? 'Order AM-1005: a television and a wall mount, delivered 2026-11-03.'
              : 'Search "' + queries[i - 1] + '": three articles, none of which lists every rule.',
            { 'gen_ai.tool.name': isOrder ? 'get_order' : 'search_kb', 'gen_ai.tool.call.id': 'call_T5_0' + n, 'risk class': 'read' }));
          if (i < chats.length - 1) out.push(step('tool_result', t[0] + t[1], 3, 'append ' + (isOrder ? 'get_order' : 'search_kb') + ' result', RESULT_NOTE));
        });
        out.push(step('guardrail', 8208, 3, 'budget check before model call 9',
          'The orchestrator checks the limits before every model call: 8 of 8 model calls used, so the task stops with status ERROR and error.type budget_exceeded.model_calls, summarizes progress, and hands the task back to the human. The eighth search result was never sent to a model.',
          { 'decision': 'stop', 'error.type': 'budget_exceeded.model_calls' }));
        return out;
      })()
    }
  ];

  // -------------------------------------------------------------------------------------------
  // Pure model
  // -------------------------------------------------------------------------------------------
  function clampNumber(value, lo, hi, fallback) {
    const n = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }

  function getTrace(id) {
    return TRACES.find(function (t) { return t.id === id; }) || TRACES[0];
  }

  function clampState(raw) {
    const r = raw || {};
    const trace = getTrace(r.traceId);
    const filters = {};
    TYPE_IDS.forEach(function (t) {
      filters[t] = r.filters && typeof r.filters[t] === 'boolean' ? r.filters[t] : true;
    });
    const sel = Math.round(clampNumber(r.selected, 0, trace.steps.length - 1, 0));
    return {
      traceId: trace.id,
      pIn: clampNumber(r.pIn, PRICE_LIMITS[0], PRICE_LIMITS[1], DEFAULTS.pIn),
      pOut: clampNumber(r.pOut, PRICE_LIMITS[0], PRICE_LIMITS[1], DEFAULTS.pOut),
      compressWaits: r.compressWaits === undefined ? DEFAULTS.compressWaits : r.compressWaits === true,
      selected: sel,
      filters: filters
    };
  }

  function isModelCall(s) { return s.type === 'plan' || s.type === 'final'; }

  /** Cost in CU: tokens x price per million tokens. Tool, check, and approval steps cost 0 CU here. */
  function stepCost(s, pIn, pOut) {
    return (s.tokensIn * pIn + s.tokensOut * pOut) / 1e6;
  }

  function totals(trace, pIn, pOut) {
    const t = { modelCalls: 0, toolCalls: 0, retries: 0, tokensIn: 0, tokensOut: 0, cost: 0, modelMs: 0, toolMs: 0, waitMs: 0, checkMs: 0 };
    trace.steps.forEach(function (s) {
      if (isModelCall(s)) { t.modelCalls += 1; t.modelMs += s.dur; }
      if (s.type === 'tool_call') { t.toolCalls += 1; t.toolMs += s.dur; if (s.attrs.retry) t.retries += 1; }
      if (s.type === 'approval') t.waitMs += s.dur;
      if (s.type === 'guardrail') t.checkMs += s.dur;
      t.tokensIn += s.tokensIn;
      t.tokensOut += s.tokensOut;
      t.cost += stepCost(s, pIn, pOut);
    });
    t.tokensTotal = t.tokensIn + t.tokensOut;
    t.latencyMs = trace.end;
    t.activeMs = trace.end - t.waitMs;
    t.status = trace.status;
    t.overBudget = [];
    if (t.modelCalls > LIMITS.modelCalls) t.overBudget.push('model calls');
    if (t.toolCalls > LIMITS.toolCalls) t.overBudget.push('tool calls');
    if (t.tokensTotal > LIMITS.tokens) t.overBudget.push('tokens');
    if (t.latencyMs > LIMITS.wallClockMs) t.overBudget.push('wall clock');
    return t;
  }

  /** Indices of the steps whose type passes the filters. */
  function visibleSteps(trace, filters) {
    const out = [];
    trace.steps.forEach(function (s, i) { if (!filters || filters[s.type] !== false) out.push(i); });
    return out;
  }

  /** Move the selection by delta among visible steps; 'first' / 'last' jump. Returns a step index. */
  function moveSelection(current, delta, visible) {
    if (visible.length === 0) return current;
    if (delta === 'first') return visible[0];
    if (delta === 'last') return visible[visible.length - 1];
    let pos = visible.indexOf(current);
    if (pos === -1) {
      // current step is hidden: go to the nearest visible step in the direction of travel
      const after = visible.filter(function (i) { return i > current; });
      const before = visible.filter(function (i) { return i < current; });
      if (delta > 0) return after.length ? after[0] : visible[visible.length - 1];
      return before.length ? before[before.length - 1] : visible[0];
    }
    pos = Math.min(visible.length - 1, Math.max(0, pos + Math.round(Number(delta) || 0)));
    return visible[pos];
  }

  /** Map real times to display times. With compressWaits, each approval wait is drawn as
      COMPRESSED_WAIT_MS and everything after it shifts left by the time removed. */
  function layout(trace, compressWaits) {
    let removed = 0;
    const rows = trace.steps.map(function (s) {
      const start = s.start - removed;
      let dur = s.dur;
      let compressed = false;
      if (compressWaits && s.type === 'approval' && s.dur > COMPRESSED_WAIT_MS) {
        removed += s.dur - COMPRESSED_WAIT_MS;
        dur = COMPRESSED_WAIT_MS;
        compressed = true;
      }
      return { start: start, dur: dur, compressed: compressed };
    });
    return { rows: rows, end: trace.end - removed, removed: removed };
  }

  function fmtMs(ms) {
    const n = Math.round(ms);
    return n >= 10000 ? (n / 1000).toFixed(1) + ' s' : n.toLocaleString('en-US') + ' ms';
  }
  function fmtInt(n) { return Math.round(n).toLocaleString('en-US'); }
  function fmtCU(cu) { return cu.toFixed(6) + ' CU'; }

  function summarize(trace, t) {
    const head = trace.status === 'OK' ? 'Completed' : 'Stopped by ' + (trace.stopReason || 'a limit');
    return head + ': ' + fmtMs(t.latencyMs) + ' wall clock' + (t.waitMs ? ' (' + fmtMs(t.waitMs) + ' waiting for people)' : '') +
      ', ' + t.modelCalls + ' model calls, ' + t.toolCalls + ' tool calls' + (t.retries ? ' (' + t.retries + ' retry)' : '') +
      ', ' + fmtInt(t.tokensIn) + ' tokens in and ' + fmtInt(t.tokensOut) + ' out, ' + fmtCU(t.cost) + '.';
  }

  const model = {
    STEP_TYPES: STEP_TYPES,
    TRACES: TRACES,
    LIMITS: LIMITS,
    PRICE_LIMITS: PRICE_LIMITS,
    COMPRESSED_WAIT_MS: COMPRESSED_WAIT_MS,
    DEFAULTS: DEFAULTS,
    clampState: clampState,
    getTrace: getTrace,
    isModelCall: isModelCall,
    stepCost: stepCost,
    totals: totals,
    visibleSteps: visibleSteps,
    moveSelection: moveSelection,
    layout: layout,
    fmtMs: fmtMs,
    fmtCU: fmtCU,
    summarize: summarize
  };

  if (typeof module === 'object' && module.exports) { module.exports = model; return; }

  // -------------------------------------------------------------------------------------------
  // UI
  // -------------------------------------------------------------------------------------------
  const SVG_NS = 'http://www.w3.org/2000/svg';
  // Fill per step type; every bar also carries its type as text, so colour is never the only cue.
  const FILL = {
    plan: 'var(--md-primary-fg-color)',
    final: 'var(--md-primary-fg-color)',
    tool_call: 'var(--md-accent-fg-color)',
    tool_result: 'var(--md-default-fg-color--light)',
    guardrail: 'var(--md-default-fg-color)',
    approval: 'var(--md-default-fg-color--lighter)'
  };
  let uid = 0;

  function el(tag, attrs, text) {
    const e = root.document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function svgEl(tag, attrs, text) {
    const e = root.document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function typeLabel(id) { return STEP_TYPES.find(function (t) { return t.id === id; }).label; }
  function typeShort(id) { return STEP_TYPES.find(function (t) { return t.id === id; }).short; }

  function mount(container) {
    uid += 1;
    const p = 'atv' + uid + '-';
    let state = clampState(DEFAULTS);

    container.textContent = '';
    container.classList.add('atv');
    container.appendChild(el('p', { class: 'atlas-viz__note' },
      'Simulated values: pre-recorded fictional traces; prices are illustrative cost units (CU), not real prices; nothing leaves your browser.'));

    const controls = el('div', { class: 'atlas-viz__controls' });
    container.appendChild(controls);
    function control(labelText, input, wide) {
      const wrap = el('div', { class: 'atlas-viz__control' });
      wrap.appendChild(el('label', { for: input.id }, labelText));
      wrap.appendChild(input);
      if (wide) wrap.style.flexBasis = '100%';
      controls.appendChild(wrap);
      return wrap;
    }
    const traceSel = el('select', { id: p + 'trace' });
    TRACES.forEach(function (t) { traceSel.appendChild(el('option', { value: t.id }, t.label)); });
    control('Trace', traceSel, true);
    const pIn = el('input', { id: p + 'pin', type: 'number', min: '0', max: String(PRICE_LIMITS[1]), step: '0.1' });
    control('Input price (CU per million tokens, assumption)', pIn);
    const pOut = el('input', { id: p + 'pout', type: 'number', min: '0', max: String(PRICE_LIMITS[1]), step: '0.1' });
    control('Output price (CU per million tokens, assumption)', pOut);
    const scaleSel = el('select', { id: p + 'scale' });
    scaleSel.appendChild(el('option', { value: 'compress' }, 'Compress human approval waits'));
    scaleSel.appendChild(el('option', { value: 'real' }, 'Real time'));
    control('Timeline scale', scaleSel);

    const fs = el('fieldset', { class: 'atlas-viz__control atv__filters' });
    fs.appendChild(el('legend', null, 'Show step types'));
    const filterBoxes = {};
    STEP_TYPES.forEach(function (t) {
      const id = p + 'f-' + t.id;
      const lab = el('label', { for: id });
      const cb = el('input', { id: id, type: 'checkbox' });
      lab.appendChild(cb);
      lab.appendChild(root.document.createTextNode(' ' + t.label));
      fs.appendChild(lab);
      filterBoxes[t.id] = cb;
      cb.addEventListener('change', function () {
        state.filters[t.id] = cb.checked;
        const vis = visibleSteps(getTrace(state.traceId), state.filters);
        if (vis.indexOf(state.selected) === -1) state.selected = moveSelection(state.selected, 1, vis);
        render();
      });
    });
    controls.appendChild(fs);

    const desc = el('div', { class: 'atv__desc' });
    container.appendChild(desc);

    const nav = el('div', { class: 'atlas-viz__buttons', role: 'group', 'aria-label': 'Step through the trace' });
    const bFirst = el('button', { type: 'button' }, 'First');
    const bPrev = el('button', { type: 'button' }, 'Previous step');
    const bNext = el('button', { type: 'button' }, 'Next step');
    const bLast = el('button', { type: 'button' }, 'Last');
    const bReset = el('button', { type: 'button' }, 'Reset');
    [bFirst, bPrev, bNext, bLast, bReset].forEach(function (b) { nav.appendChild(b); });
    container.appendChild(nav);

    const out = el('div', { class: 'atlas-viz__output' });
    container.appendChild(out);
    const summary = el('p', { class: 'atlas-viz__summary', 'aria-live': 'polite' });
    out.appendChild(summary);
    const position = el('p', { 'aria-live': 'polite' });
    out.appendChild(position);

    out.appendChild(el('p', { class: 'atlas-viz__note' },
      'Timeline: one row per shown step; click a bar, or focus the timeline and use the Left and Right arrow keys (Home and End jump).'));
    const timeline = el('div', { class: 'atv__timeline', tabindex: '0', role: 'group', 'aria-label': 'Span timeline. Use Left and Right arrow keys to move between steps.' });
    out.appendChild(timeline);

    const grid = el('div', { class: 'atv__grid' });
    out.appendChild(grid);
    const details = el('section', { class: 'atv__details', 'aria-label': 'Selected step details' });
    grid.appendChild(details);
    const totalsBox = el('section', { class: 'atv__totals', 'aria-label': 'Trace totals' });
    grid.appendChild(totalsBox);

    function select(i) { state.selected = i; render(); }
    function move(d) { select(moveSelection(state.selected, d, visibleSteps(getTrace(state.traceId), state.filters))); }

    traceSel.addEventListener('change', function () { state = clampState(Object.assign({}, state, { traceId: traceSel.value, selected: 0 })); render(); });
    pIn.addEventListener('change', function () { state = clampState(Object.assign({}, state, { pIn: pIn.value })); render(); });
    pOut.addEventListener('change', function () { state = clampState(Object.assign({}, state, { pOut: pOut.value })); render(); });
    scaleSel.addEventListener('change', function () { state.compressWaits = scaleSel.value === 'compress'; render(); });
    bFirst.addEventListener('click', function () { move('first'); });
    bPrev.addEventListener('click', function () { move(-1); });
    bNext.addEventListener('click', function () { move(1); });
    bLast.addEventListener('click', function () { move('last'); });
    bReset.addEventListener('click', function () { state = clampState(DEFAULTS); render(); });
    timeline.addEventListener('keydown', function (e) {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'first', End: 'last' };
      if (Object.prototype.hasOwnProperty.call(keys, e.key)) { e.preventDefault(); move(keys[e.key]); }
    });

    function render() {
      state = clampState(state);
      const trace = getTrace(state.traceId);
      const t = totals(trace, state.pIn, state.pOut);
      const vis = visibleSteps(trace, state.filters);

      traceSel.value = trace.id;
      pIn.value = String(state.pIn);
      pOut.value = String(state.pOut);
      scaleSel.value = state.compressWaits ? 'compress' : 'real';
      STEP_TYPES.forEach(function (ty) { filterBoxes[ty.id].checked = state.filters[ty.id]; });

      desc.textContent = '';
      desc.appendChild(el('p', null, 'Task: "' + trace.task + '"'));
      desc.appendChild(el('p', null, trace.outcome));
      desc.appendChild(el('p', { class: 'atlas-viz__note' }, 'Source: ' + trace.source));

      summary.textContent = summarize(trace, t);
      const pos = vis.indexOf(state.selected);
      const s = trace.steps[state.selected];
      position.textContent = vis.length === 0 ? 'No step types selected.'
        : 'Step ' + (pos + 1) + ' of ' + vis.length + ' shown (' + trace.steps.length + ' in the trace): ' + typeLabel(s.type) + ', ' + s.name + '.';
      bPrev.disabled = vis.length === 0 || pos <= 0;
      bFirst.disabled = bPrev.disabled;
      bNext.disabled = vis.length === 0 || pos === vis.length - 1;
      bLast.disabled = bNext.disabled;

      drawTimeline(trace, vis);
      drawDetails(trace, vis);
      drawTotals(t);
    }

    function drawTimeline(trace, vis) {
      timeline.textContent = '';
      const lay = layout(trace, state.compressWaits);
      const W = 760, left = 230, right = 70, top = 26, rowH = 18;
      const H = top + Math.max(1, vis.length) * rowH + 8;
      const span = Math.max(1, lay.end);
      const x = function (ms) { return left + (W - left - right) * ms / span; };
      const aria = trace.label + ': ' + vis.length + ' steps shown over ' + fmtMs(trace.end) + ' of wall-clock time' +
        (state.compressWaits && lay.removed > 0 ? ', approval waits compressed' : '') + '. Selected: step ' + (state.selected + 1) + ', ' + trace.steps[state.selected].name + '.';
      const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': aria });
      // axis: 5 ticks in display time, labelled in real time when nothing is compressed
      for (let k = 0; k <= 4; k++) {
        const ms = span * k / 4;
        svg.appendChild(svgEl('line', { x1: x(ms), x2: x(ms), y1: top - 6, y2: H - 4, stroke: 'currentColor', 'stroke-opacity': 0.15 }));
        const lbl = state.compressWaits && lay.removed > 0 ? (k === 0 ? '0' : '') : fmtMs(ms);
        if (lbl) svg.appendChild(svgEl('text', { x: x(ms), y: 14, 'text-anchor': k === 4 ? 'end' : (k === 0 ? 'start' : 'middle') }, lbl));
      }
      if (state.compressWaits && lay.removed > 0) {
        svg.appendChild(svgEl('text', { x: x(span), y: 14, 'text-anchor': 'end' }, 'not to scale: waits compressed'));
      }
      vis.forEach(function (i, r) {
        const st = trace.steps[i];
        const row = lay.rows[i];
        const y = top + r * rowH;
        const g = svgEl('g', { class: 'atv__row' });
        const selected = i === state.selected;
        if (selected) g.appendChild(svgEl('rect', { x: 0, y: y, width: W, height: rowH, fill: 'var(--md-accent-fg-color)', 'fill-opacity': 0.12 }));
        g.appendChild(svgEl('text', { x: 4, y: y + 13, 'font-weight': selected ? 'bold' : 'normal' },
          (selected ? '▶ ' : '') + (i + 1) + ' ' + typeShort(st.type) + ': ' + (st.name.length > 26 ? st.name.slice(0, 25) + '…' : st.name)));
        const bx = x(row.start);
        const bw = Math.max(2, x(row.start + row.dur) - bx);
        g.appendChild(svgEl('rect', {
          x: bx, y: y + 3, width: bw, height: rowH - 6, fill: FILL[st.type],
          'fill-opacity': st.type === 'approval' ? 0.5 : 0.8,
          stroke: selected ? 'var(--md-accent-fg-color)' : 'none', 'stroke-width': 2,
          'stroke-dasharray': st.attrs['error.type'] === 'timeout' ? '4 2' : ''
        }));
        if (row.compressed) g.appendChild(svgEl('text', { x: bx + bw / 2, y: y + 13, 'text-anchor': 'middle', 'font-weight': 'bold' }, '//'));
        let tag = fmtMs(st.dur);
        if (st.attrs['error.type'] === 'timeout') tag += ' timeout';
        if (st.type === 'guardrail' && st.attrs.decision) tag += ' ' + st.attrs.decision.split(',')[0];
        const tx = bx + bw + 4;
        g.appendChild(svgEl('text', tx > W - right + 40 ? { x: bx - 4, y: y + 13, 'text-anchor': 'end' } : { x: tx, y: y + 13 }, tag));
        g.style.cursor = 'pointer';
        g.addEventListener('click', function () { select(i); timeline.focus(); });
        svg.appendChild(g);
      });
      timeline.appendChild(svg);
    }

    function drawDetails(trace, vis) {
      details.textContent = '';
      if (vis.length === 0) { details.appendChild(el('p', null, 'Select at least one step type.')); return; }
      const s = trace.steps[state.selected];
      details.appendChild(el('h3', null, 'Step ' + (state.selected + 1) + ': ' + s.name));
      const dl = el('dl', { class: 'atv__dl' });
      function item(k, v) { dl.appendChild(el('dt', null, k)); dl.appendChild(el('dd', null, v)); }
      item('Type', typeLabel(s.type));
      item('Start (offset from task start)', fmtMs(s.start));
      item('Duration', fmtMs(s.dur));
      if (isModelCall(s)) {
        item('Tokens in / out', fmtInt(s.tokensIn) + ' / ' + fmtInt(s.tokensOut));
        item('Cost', stepCost(s, state.pIn, state.pOut).toFixed(7) + ' CU' + ' = (' + fmtInt(s.tokensIn) + ' × ' + state.pIn + ' + ' + fmtInt(s.tokensOut) + ' × ' + state.pOut + ') / 1,000,000');
      } else {
        item('Tokens', 'none on this span: a tool result costs tokens only when the next model call reads it');
      }
      Object.keys(s.attrs).forEach(function (k) { item(k, s.attrs[k]); });
      details.appendChild(dl);
      details.appendChild(el('p', null, s.detail));
    }

    function drawTotals(t) {
      totalsBox.textContent = '';
      totalsBox.appendChild(el('h3', null, 'Totals for the whole trace'));
      const tbl = el('table', { class: 'atlas-viz__table' });
      const tb = el('tbody');
      function row(k, v) { const tr = el('tr'); tr.appendChild(el('th', { scope: 'row' }, k)); tr.appendChild(el('td', null, v)); tb.appendChild(tr); }
      row('Status', t.status === 'OK' ? 'OK (completed)' : 'ERROR (stopped by a limit)');
      row('Wall-clock latency', fmtMs(t.latencyMs) + ' (limit ' + fmtMs(LIMITS.wallClockMs) + ')');
      row('Waiting for people', fmtMs(t.waitMs));
      row('Time in model calls / tools / checks', fmtMs(t.modelMs) + ' / ' + fmtMs(t.toolMs) + ' / ' + fmtMs(t.checkMs));
      row('Model calls', t.modelCalls + ' of ' + LIMITS.modelCalls);
      row('Tool calls (attempts)', t.toolCalls + ' of ' + LIMITS.toolCalls + (t.retries ? ', ' + t.retries + ' retry' : ''));
      row('Tokens in / out', fmtInt(t.tokensIn) + ' / ' + fmtInt(t.tokensOut));
      row('Tokens total', fmtInt(t.tokensTotal) + ' of ' + fmtInt(LIMITS.tokens));
      row('Estimated cost', fmtCU(t.cost) + ' at ' + state.pIn + ' / ' + state.pOut + ' CU per million in / out');
      tbl.appendChild(tb);
      totalsBox.appendChild(tbl);
      totalsBox.appendChild(el('p', { class: 'atlas-viz__note' }, 'Totals ignore the step filters. Limits are AtlasMart assumptions (8 model calls, 12 tool calls, 30,000 tokens, 120 s per task).'));
    }

    render();
  }

  root.document.querySelectorAll('[data-viz="agent-trace-viewer"]').forEach(mount);
})(typeof window !== 'undefined' ? window : globalThis);
