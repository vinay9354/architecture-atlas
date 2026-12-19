/* Latency budget calculator - Architecture Atlas interactive visualization. Simulated data only;
   runs entirely in the browser; sends nothing anywhere. Model: pure functions below, tested in
   tests/interactive/latency-budget-calculator.test.js. */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------------------------
  // Model (pure, deterministic; no DOM)
  // ---------------------------------------------------------------------------------------------

  const PERCENTILES = [90, 95, 99, 99.9];
  const MAX_STAGES = 8;
  const LIMITS = {
    targetMs: [1, 60000],
    stageMs: [0, 60000],
    roundTrips: [0, 50],
    rttMs: [0, 1000],
    fanN: [0, 1000],
    callMs: [0, 60000],
    tailPct: [0, 100],
    timeoutMs: [1, 60000],
    retries: [0, 5],
    backoffMs: [0, 60000],
  };

  function clampNumber(value, lo, hi, fallback) {
    const n = typeof value === 'number' ? value : parseFloat(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }

  function clampInt(value, lo, hi, fallback) {
    return Math.round(clampNumber(value, lo, hi, fallback));
  }

  function cleanName(value, index) {
    const s = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    return s || 'Stage ' + (index + 1);
  }

  function copy(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Default: the AtlasMart Tracking API read on the cache-miss path, at p99, against NFR-3's
  // 800 ms p99 target at the gateway, with the resilience page's single Event Store retry.
  const DEFAULTS = {
    percentile: 99,
    targetMs: 800,
    stages: [
      { name: 'Gateway: TLS, routing, token check', ms: 15 },
      { name: 'Tracking API own work', ms: 30 },
      { name: 'Status Cache read', ms: 10 },
      { name: 'Event Store read', ms: 200 },
      { name: 'Serialize and return to gateway', ms: 10 },
    ],
    roundTrips: 0,
    rttMs: 2,
    fanOut: { n: 0, callMs: 100, tailPct: 1 },
    retry: { enabled: true, stageIndex: 3, timeoutMs: 250, retries: 1, backoffMs: 50 },
  };

  const PRESETS = [
    {
      id: 'p99-retry',
      label: 'Tracking API at p99, one retry',
      description: 'NFR-3 p99 800 ms; Event Store p99 assumed 200 ms; 250 ms timeout and one ' +
        'retry with up to 50 ms backoff (resilience page).',
      input: DEFAULTS,
    },
    {
      id: 'p95-light',
      label: 'p95 budget at light load',
      description: 'The performance page\'s cache-miss path at light load: 95 ms of the ' +
        '300 ms p95 target.',
      input: {
        percentile: 95,
        targetMs: 300,
        stages: [
          { name: 'Gateway: TLS, routing, token check', ms: 15 },
          { name: 'Tracking API own work', ms: 30 },
          { name: 'Event Store read (cache miss)', ms: 40 },
          { name: 'Serialize and return to gateway', ms: 10 },
        ],
        roundTrips: 0,
        rttMs: 2,
        fanOut: { n: 0, callMs: 100, tailPct: 5 },
        retry: { enabled: false, stageIndex: 2, timeoutMs: 250, retries: 1, backoffMs: 50 },
      },
    },
    {
      id: 'p95-90pct',
      label: 'p95 budget at 90% utilization',
      description: 'The same path with the M/M/1 multiplier 1 / (1 - 0.9) = 10 on the API and ' +
        'the database: 725 ms against 300 ms.',
      input: {
        percentile: 95,
        targetMs: 300,
        stages: [
          { name: 'Gateway: TLS, routing, token check', ms: 15 },
          { name: 'Tracking API own work (x10 queueing)', ms: 300 },
          { name: 'Event Store read (x10 queueing)', ms: 400 },
          { name: 'Serialize and return to gateway', ms: 10 },
        ],
        roundTrips: 0,
        rttMs: 2,
        fanOut: { n: 0, callMs: 100, tailPct: 5 },
        retry: { enabled: false, stageIndex: 2, timeoutMs: 250, retries: 1, backoffMs: 50 },
      },
    },
    {
      id: 'fan-out-8',
      label: 'Agent search: fan-out to 8 groups',
      description: 'The scaling page\'s scatter-gather search: 8 partition groups, each within ' +
        '100 ms at p99. Reusing 800 ms as the target is an assumption.',
      input: {
        percentile: 99,
        targetMs: 800,
        stages: [
          { name: 'Gateway: TLS, routing, token check', ms: 15 },
          { name: 'Search API own work', ms: 30 },
          { name: 'Merge results and return', ms: 10 },
        ],
        roundTrips: 0,
        rttMs: 2,
        fanOut: { n: 8, callMs: 100, tailPct: 1 },
        retry: { enabled: false, stageIndex: 1, timeoutMs: 250, retries: 1, backoffMs: 50 },
      },
    },
  ];

  function normalize(input) {
    const src = input && typeof input === 'object' ? input : {};
    const d = DEFAULTS;
    const pct = PERCENTILES.indexOf(Number(src.percentile)) >= 0 ? Number(src.percentile) : d.percentile;
    let stagesIn = Array.isArray(src.stages) ? src.stages.slice(0, MAX_STAGES) : copy(d.stages);
    if (stagesIn.length === 0) stagesIn = [{ name: 'Stage 1', ms: 0 }];
    const stages = stagesIn.map(function (s, i) {
      const st = s && typeof s === 'object' ? s : {};
      return { name: cleanName(st.name, i), ms: clampNumber(st.ms, LIMITS.stageMs[0], LIMITS.stageMs[1], 0) };
    });
    const f = src.fanOut && typeof src.fanOut === 'object' ? src.fanOut : {};
    const r = src.retry && typeof src.retry === 'object' ? src.retry : {};
    return {
      percentile: pct,
      targetMs: clampNumber(src.targetMs, LIMITS.targetMs[0], LIMITS.targetMs[1], d.targetMs),
      stages: stages,
      roundTrips: clampInt(src.roundTrips, LIMITS.roundTrips[0], LIMITS.roundTrips[1], d.roundTrips),
      rttMs: clampNumber(src.rttMs, LIMITS.rttMs[0], LIMITS.rttMs[1], d.rttMs),
      fanOut: {
        n: clampInt(f.n, LIMITS.fanN[0], LIMITS.fanN[1], d.fanOut.n),
        callMs: clampNumber(f.callMs, LIMITS.callMs[0], LIMITS.callMs[1], d.fanOut.callMs),
        tailPct: clampNumber(f.tailPct, LIMITS.tailPct[0], LIMITS.tailPct[1], d.fanOut.tailPct),
      },
      retry: {
        enabled: r.enabled === undefined ? d.retry.enabled : Boolean(r.enabled),
        stageIndex: clampInt(r.stageIndex, 0, stages.length - 1, Math.min(d.retry.stageIndex, stages.length - 1)),
        timeoutMs: clampNumber(r.timeoutMs, LIMITS.timeoutMs[0], LIMITS.timeoutMs[1], d.retry.timeoutMs),
        retries: clampInt(r.retries, LIMITS.retries[0], LIMITS.retries[1], d.retry.retries),
        backoffMs: clampNumber(r.backoffMs, LIMITS.backoffMs[0], LIMITS.backoffMs[1], d.retry.backoffMs),
      },
    };
  }

  /** Probability that at least one of n independent calls exceeds its latency value. */
  function fanOutTail(p, n) {
    const pp = clampNumber(p, 0, 1, 0);
    const nn = clampInt(n, 0, LIMITS.fanN[1], 0);
    if (nn === 0) return 0;
    return 1 - Math.pow(1 - pp, nn);
  }

  /** Per-call tail probability needed so that n parallel calls together exceed it with probability p. */
  function perCallTailFor(p, n) {
    const pp = clampNumber(p, 0, 1, 0);
    const nn = clampInt(n, 1, LIMITS.fanN[1], 1);
    return 1 - Math.pow(1 - pp, 1 / nn);
  }

  function round1(x) {
    return Math.round(x * 10) / 10;
  }

  function fmtMs(x) {
    return (Math.round(x * 10) / 10).toLocaleString('en-US') + ' ms';
  }

  function fmtPct(x, digits) {
    const d = digits === undefined ? 1 : digits;
    return (x * 100).toFixed(d) + '%';
  }

  function pLabel(pct) {
    return 'p' + String(pct);
  }

  function compute(input) {
    const s = normalize(input);
    const tailStage = (100 - s.percentile) / 100;
    const items = s.stages.map(function (st, i) {
      return { key: 'stage-' + i, label: st.name, ms: st.ms, kind: 'stage' };
    });
    const networkMs = s.roundTrips * s.rttMs;
    if (s.roundTrips > 0) {
      items.push({
        key: 'network',
        label: 'Network: ' + s.roundTrips + ' round trip' + (s.roundTrips === 1 ? '' : 's') + ' x ' + fmtMs(s.rttMs),
        ms: networkMs,
        kind: 'network',
      });
    }
    let tail = null;
    if (s.fanOut.n > 0) {
      const p = s.fanOut.tailPct / 100;
      const any = fanOutTail(p, s.fanOut.n);
      items.push({
        key: 'fanout',
        label: 'Parallel fan-out to ' + s.fanOut.n + ' backend' + (s.fanOut.n === 1 ? '' : 's'),
        ms: s.fanOut.callMs,
        kind: 'fanout',
      });
      tail = {
        n: s.fanOut.n,
        p: p,
        callMs: s.fanOut.callMs,
        probAnySlow: any,
        probAllFast: 1 - any,
        perCallTailNeeded: perCallTailFor(p, s.fanOut.n),
      };
    }
    const totalMs = items.reduce(function (a, it) { return a + it.ms; }, 0);
    const headroomMs = s.targetMs - totalMs;
    items.forEach(function (it) { it.sharePct = s.targetMs > 0 ? (it.ms / s.targetMs) * 100 : 0; });

    // Union bound: the summed budget is exceeded only if at least one part exceeds its own value,
    // so at most (sum of the parts' tail probabilities) of requests exceed it, whatever the
    // dependence between stages. Network round trips are treated as fixed (no tail).
    const unionBound = Math.min(1, s.stages.length * tailStage + (tail ? tail.probAnySlow : 0));

    let retry = null;
    if (s.retry.enabled) {
      const st = s.stages[s.retry.stageIndex];
      const othersMs = totalMs - st.ms;
      const attempts = s.retry.retries + 1;
      const worstMs = othersMs + attempts * s.retry.timeoutMs + s.retry.retries * s.retry.backoffMs;
      const remainingAfterFirstMs = s.targetMs - othersMs - s.retry.timeoutMs;
      const perRetryMs = s.retry.timeoutMs + s.retry.backoffMs;
      const maxRetriesThatFit = remainingAfterFirstMs < 0 ? 0 : Math.floor(remainingAfterFirstMs / perRetryMs + 1e-9);
      retry = {
        stageIndex: s.retry.stageIndex,
        stageName: st.name,
        stageMs: st.ms,
        timeoutMs: s.retry.timeoutMs,
        retries: s.retry.retries,
        backoffMs: s.retry.backoffMs,
        attempts: attempts,
        worstMs: worstMs,
        worstHeadroomMs: s.targetMs - worstMs,
        fits: worstMs <= s.targetMs,
        firstAttemptFits: othersMs + s.retry.timeoutMs <= s.targetMs,
        remainingAfterFirstMs: remainingAfterFirstMs,
        neededPerRetryMs: perRetryMs,
        maxRetriesThatFit: maxRetriesThatFit,
        timeoutBelowStage: s.retry.timeoutMs < st.ms,
      };
    }

    const met = headroomMs >= 0;
    const parts = [];
    if (met) {
      parts.push('Budget met: the path uses ' + fmtMs(totalMs) + ' of the ' + fmtMs(s.targetMs) + ' ' +
        pLabel(s.percentile) + ' target, leaving ' + fmtMs(headroomMs) + ' (' +
        fmtPct(headroomMs / s.targetMs, 0) + ') headroom.');
    } else {
      parts.push('Budget missed: the path needs ' + fmtMs(totalMs) + ' against the ' + fmtMs(s.targetMs) +
        ' ' + pLabel(s.percentile) + ' target, over by ' + fmtMs(-headroomMs) + '.');
    }
    if (tail) {
      parts.push('Fan-out: ' + fmtPct(tail.probAnySlow) + ' of requests wait for at least one slow backend.');
    }
    if (retry) {
      parts.push(retry.fits
        ? 'Worst case with ' + retry.retries + ' retr' + (retry.retries === 1 ? 'y' : 'ies') + ' is ' + fmtMs(retry.worstMs) + ', inside the target.'
        : 'Worst case with ' + retry.retries + ' retr' + (retry.retries === 1 ? 'y' : 'ies') + ' is ' + fmtMs(retry.worstMs) + ', over the target by ' + fmtMs(-retry.worstHeadroomMs) + '.');
    }

    return {
      input: s,
      items: items,
      networkMs: networkMs,
      totalMs: totalMs,
      targetMs: s.targetMs,
      headroomMs: headroomMs,
      met: met,
      tailPerStage: tailStage,
      unionBound: unionBound,
      tail: tail,
      retry: retry,
      summary: parts.join(' '),
    };
  }

  const model = {
    PERCENTILES: PERCENTILES,
    MAX_STAGES: MAX_STAGES,
    LIMITS: LIMITS,
    DEFAULTS: DEFAULTS,
    PRESETS: PRESETS,
    clampNumber: clampNumber,
    normalize: normalize,
    fanOutTail: fanOutTail,
    perCallTailFor: perCallTailFor,
    compute: compute,
    round1: round1,
    defaults: function () { return copy(DEFAULTS); },
  };

  if (typeof module === 'object' && module.exports) { module.exports = model; return; }

  // ---------------------------------------------------------------------------------------------
  // View (browser only)
  // ---------------------------------------------------------------------------------------------

  const SVG_NS = 'http://www.w3.org/2000/svg';
  let mountCount = 0;

  function el(tag, attrs, children) {
    const e = root.document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : String(v));
    });
    // Let fieldsets shrink below their widest option and selects fit narrow screens.
    if (tag === 'fieldset') e.style.minWidth = '0';
    if (tag === 'select') e.style.maxWidth = '100%';
    (children || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }

  function svg(tag, attrs, text) {
    const e = root.document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, String(attrs[k])); });
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function numberField(id, label, value, lo, hi, step, hint) {
    const input = el('input', { type: 'number', id: id, min: lo, max: hi, step: step || 1, value: value, inputmode: 'decimal' });
    const wrap = el('div', { class: 'atlas-viz__control' }, [el('label', { for: id, text: label }), input]);
    if (hint) wrap.appendChild(el('span', { class: 'atlas-viz__note', text: hint }));
    return { wrap: wrap, input: input };
  }

  function mount(container) {
    mountCount += 1;
    const uid = 'lbc' + mountCount + '-';
    let state = model.defaults();

    container.textContent = '';
    const intro = el('p', { class: 'atlas-viz__note', text: 'Simulated values: AtlasMart assumptions from the linked pages. Edit any number; results update as you type. Every latency is at the percentile you choose.' });
    const form = el('div');
    const buttons = el('div', { class: 'atlas-viz__buttons', role: 'group', 'aria-label': 'Presets and reset' });
    const presetNote = el('p', { class: 'atlas-viz__note', id: uid + 'preset-note' });
    const summary = el('p', { class: 'atlas-viz__summary', 'aria-live': 'polite', id: uid + 'summary' });
    const chartWrap = el('div');
    const legend = el('ol', { class: 'atlas-viz__output' });
    const details = el('ul', { class: 'atlas-viz__output' });
    const caveat = el('p', { class: 'atlas-viz__note' });
    container.appendChild(intro);
    container.appendChild(form);
    container.appendChild(buttons);
    container.appendChild(presetNote);
    const out = el('div', { class: 'atlas-viz__output' }, [summary, chartWrap, legend, details, caveat]);
    container.appendChild(out);

    PRESETS.forEach(function (p) {
      const b = el('button', { type: 'button', text: p.label, 'aria-pressed': 'false', 'data-preset': p.id });
      b.addEventListener('click', function () {
        state = copy(p.input);
        buildForm();
        render();
        setPressed(p.id);
        presetNote.textContent = 'Preset: ' + p.description;
      });
      buttons.appendChild(b);
    });
    const reset = el('button', { type: 'button', text: 'Reset to defaults' });
    reset.addEventListener('click', function () {
      state = model.defaults();
      buildForm();
      render();
      setPressed('p99-retry');
      presetNote.textContent = 'Defaults restored.';
    });
    buttons.appendChild(reset);

    function setPressed(id) {
      buttons.querySelectorAll('button[data-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-preset') === id ? 'true' : 'false');
      });
    }

    function onEdit() {
      setPressed('');
      render();
    }

    function buildForm() {
      form.textContent = '';
      const s = normalize(state);
      state = s;

      // Target
      const fsT = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Target' })]);
      const pctId = uid + 'pct';
      const pctSel = el('select', { id: pctId });
      PERCENTILES.forEach(function (p) {
        const o = el('option', { value: p, text: 'p' + p });
        if (p === s.percentile) o.selected = true;
        pctSel.appendChild(o);
      });
      pctSel.addEventListener('change', function () { state.percentile = Number(pctSel.value); onEdit(); });
      fsT.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: pctId, text: 'Percentile of target and stages' }), pctSel]));
      const tgt = numberField(uid + 'target', 'End-to-end target (ms)', s.targetMs, LIMITS.targetMs[0], LIMITS.targetMs[1], 1);
      tgt.input.addEventListener('input', function () { state.targetMs = tgt.input.value; onEdit(); });
      fsT.appendChild(tgt.wrap);
      form.appendChild(fsT);

      // Stages
      const fsS = el('fieldset', {}, [el('legend', { text: 'Sequential stages (latency at the chosen percentile)' })]);
      s.stages.forEach(function (st, i) {
        const row = el('div', { class: 'atlas-viz__controls' });
        const nameId = uid + 'sn' + i;
        const msId = uid + 'sm' + i;
        const name = el('input', { type: 'text', id: nameId, value: st.name, maxlength: 60 });
        name.addEventListener('input', function () { state.stages[i].name = name.value; renderSoon(); setPressed(''); });
        const ms = el('input', { type: 'number', id: msId, min: 0, max: LIMITS.stageMs[1], step: 1, value: st.ms, inputmode: 'decimal' });
        ms.addEventListener('input', function () { state.stages[i].ms = ms.value; onEdit(); });
        row.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: nameId, text: 'Stage ' + (i + 1) + ' name' }), name]));
        row.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: msId, text: 'Stage ' + (i + 1) + ' latency (ms)' }), ms]));
        const rm = el('button', { type: 'button', text: 'Remove stage ' + (i + 1), disabled: s.stages.length <= 1 });
        rm.addEventListener('click', function () {
          state.stages.splice(i, 1);
          if (state.retry.stageIndex >= i && state.retry.stageIndex > 0) state.retry.stageIndex -= 1;
          buildForm();
          onEdit();
          const next = form.querySelector('#' + uid + 'add');
          if (next) next.focus();
        });
        row.appendChild(el('div', { class: 'atlas-viz__buttons' }, [rm]));
        fsS.appendChild(row);
      });
      const add = el('button', { type: 'button', id: uid + 'add', text: 'Add stage', disabled: s.stages.length >= MAX_STAGES });
      add.addEventListener('click', function () {
        state.stages.push({ name: 'Stage ' + (state.stages.length + 1), ms: 10 });
        buildForm();
        onEdit();
        const f = form.querySelector('#' + uid + 'sn' + (state.stages.length - 1));
        if (f) f.focus();
      });
      fsS.appendChild(el('div', { class: 'atlas-viz__buttons' }, [add]));
      form.appendChild(fsS);

      // Network
      const fsN = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Extra network round trips (not already inside a stage)' })]);
      const rt = numberField(uid + 'rt', 'Round trips', s.roundTrips, 0, LIMITS.roundTrips[1], 1);
      rt.input.addEventListener('input', function () { state.roundTrips = rt.input.value; onEdit(); });
      const rtt = numberField(uid + 'rtt', 'Round-trip time each (ms)', s.rttMs, 0, LIMITS.rttMs[1], 0.5, 'In a zone: about 1 ms or less; across zones: 1-2 ms; across regions: tens of ms.');
      rtt.input.addEventListener('input', function () { state.rttMs = rtt.input.value; onEdit(); });
      fsN.appendChild(rt.wrap);
      fsN.appendChild(rtt.wrap);
      form.appendChild(fsN);

      // Fan-out
      const fsF = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Parallel fan-out (0 backends = none)' })]);
      const nId = uid + 'fn';
      const nOut = el('output', { for: nId, text: String(s.fanOut.n) });
      const nRange = el('input', { type: 'range', id: nId, min: 0, max: 100, step: 1, value: Math.min(100, s.fanOut.n) });
      nRange.addEventListener('input', function () { state.fanOut.n = nRange.value; nOut.textContent = nRange.value; onEdit(); });
      const nLabel = el('label', { for: nId }, []);
      nLabel.appendChild(root.document.createTextNode('Backends called in parallel: '));
      nLabel.appendChild(nOut);
      fsF.appendChild(el('div', { class: 'atlas-viz__control' }, [nLabel, nRange]));
      const call = numberField(uid + 'fc', 'Each backend\'s latency at that percentile (ms)', s.fanOut.callMs, 0, LIMITS.callMs[1], 1);
      call.input.addEventListener('input', function () { state.fanOut.callMs = call.input.value; onEdit(); });
      fsF.appendChild(call.wrap);
      const tail = numberField(uid + 'ft', 'Chance one call is slower than that (%)', s.fanOut.tailPct, 0, 100, 0.1, 'A p99 value is exceeded by 1% of calls.');
      tail.input.addEventListener('input', function () { state.fanOut.tailPct = tail.input.value; onEdit(); });
      fsF.appendChild(tail.wrap);
      form.appendChild(fsF);

      // Retry
      const fsR = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Timeout and retry on one stage' })]);
      const enId = uid + 're';
      const en = el('input', { type: 'checkbox', id: enId });
      en.checked = s.retry.enabled;
      en.addEventListener('change', function () { state.retry.enabled = en.checked; onEdit(); });
      fsR.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: enId, text: 'Retry enabled' }), en]));
      const stId = uid + 'rs';
      const stSel = el('select', { id: stId });
      s.stages.forEach(function (st, i) {
        const o = el('option', { value: i, text: (i + 1) + '. ' + st.name });
        if (i === s.retry.stageIndex) o.selected = true;
        stSel.appendChild(o);
      });
      stSel.addEventListener('change', function () { state.retry.stageIndex = Number(stSel.value); onEdit(); });
      fsR.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: stId, text: 'Stage that is retried' }), stSel]));
      const to = numberField(uid + 'rto', 'Timeout per attempt (ms)', s.retry.timeoutMs, 1, LIMITS.timeoutMs[1], 1);
      to.input.addEventListener('input', function () { state.retry.timeoutMs = to.input.value; onEdit(); });
      const rn = numberField(uid + 'rn', 'Retries', s.retry.retries, 0, LIMITS.retries[1], 1);
      rn.input.addEventListener('input', function () { state.retry.retries = rn.input.value; onEdit(); });
      const bo = numberField(uid + 'rb', 'Maximum backoff before each retry (ms)', s.retry.backoffMs, 0, LIMITS.backoffMs[1], 1);
      bo.input.addEventListener('input', function () { state.retry.backoffMs = bo.input.value; onEdit(); });
      fsR.appendChild(to.wrap);
      fsR.appendChild(rn.wrap);
      fsR.appendChild(bo.wrap);
      form.appendChild(fsR);
    }

    let pending = 0;
    function renderSoon() {
      if (pending) return;
      pending = root.setTimeout(function () { pending = 0; render(); }, 80);
    }

    function render() {
      const r = compute(state);
      // Keep the retry stage selector's option names in sync with edited stage names.
      const stSel = form.querySelector('#' + uid + 'rs');
      if (stSel) {
        r.input.stages.forEach(function (st, i) { if (stSel.options[i]) stSel.options[i].textContent = (i + 1) + '. ' + st.name; });
      }
      summary.textContent = r.summary;
      drawChart(r);

      legend.textContent = '';
      r.items.forEach(function (it, i) {
        legend.appendChild(el('li', { text: it.label + ': ' + fmtMs(it.ms) + ' (' + it.sharePct.toFixed(1) + '% of target)' + (it.kind === 'fanout' ? ', the slowest of the parallel calls, budgeted at their ' + pLabel(r.input.percentile) : '') }));
        legend.lastChild.setAttribute('value', String(i + 1));
      });
      legend.appendChild(el('li', { text: r.met ? 'Headroom (hatched): ' + fmtMs(r.headroomMs) : 'Overrun (cross-hatched, beyond the target line): ' + fmtMs(-r.headroomMs) }));
      legend.lastChild.setAttribute('value', String(r.items.length + 1));

      details.textContent = '';
      if (r.tail) {
        details.appendChild(el('li', { text: 'Fan-out tail: with ' + r.tail.n + ' independent calls each slower than ' + fmtMs(r.tail.callMs) + ' ' + fmtPct(r.tail.p, 2) + ' of the time, 1 - (1 - ' + r.tail.p.toFixed(4) + ')^' + r.tail.n + ' = ' + fmtPct(r.tail.probAnySlow) + ' of requests wait for at least one slow call; only ' + fmtPct(r.tail.probAllFast) + ' see every call within its ' + pLabel(r.input.percentile) + '.' }));
        details.appendChild(el('li', { text: 'To keep that stage within ' + fmtMs(r.tail.callMs) + ' for ' + fmtPct(1 - r.tail.p, 1) + ' of requests, each backend would need to meet it for ' + fmtPct(1 - r.tail.perCallTailNeeded, 2) + ' of calls (a per-call tail of ' + fmtPct(r.tail.perCallTailNeeded, 3) + ').' }));
      } else {
        details.appendChild(el('li', { text: 'No parallel fan-out. Set the number of backends above 0 to see tail amplification.' }));
      }
      if (r.retry) {
        const t = r.retry;
        const lines = [];
        lines.push('Retry on "' + t.stageName + '": ' + t.attempts + ' attempts x ' + fmtMs(t.timeoutMs) + ' timeout + ' + t.retries + ' x ' + fmtMs(t.backoffMs) + ' backoff replaces its ' + fmtMs(t.stageMs) + ', so the worst case is ' + fmtMs(t.worstMs) + (t.fits ? ' (' + fmtMs(t.worstHeadroomMs) + ' inside the target).' : ' (over the target by ' + fmtMs(-t.worstHeadroomMs) + ').'));
        lines.push('After the first attempt times out, ' + fmtMs(t.remainingAfterFirstMs) + ' of budget remain for the rest of the path; each retry needs ' + fmtMs(t.neededPerRetryMs) + ' (backoff + timeout), so at most ' + t.maxRetriesThatFit + ' retr' + (t.maxRetriesThatFit === 1 ? 'y fits' : 'ies fit') + '.');
        if (t.timeoutBelowStage) lines.push('Warning: the timeout is shorter than the stage\'s own ' + pLabel(r.input.percentile) + ' latency, so healthy calls in the tail will time out and be retried.');
        if (!t.firstAttemptFits) lines.push('Warning: even one attempt that runs to its timeout does not fit in the target.');
        lines.forEach(function (line) {
          details.appendChild(el('li', { class: line.indexOf('Warning') === 0 ? 'atlas-viz__warn' : '', text: line.replace(/^Warning: /, '') }));
        });
      } else {
        details.appendChild(el('li', { text: 'Retry disabled. A timeout with no retry turns a slow call into a fast error or fallback.' }));
      }
      caveat.textContent = 'Adding percentiles is a conservative approximation, not exact: stages rarely hit their tails on the same request, so the real end-to-end ' + pLabel(r.input.percentile) + ' is usually below the sum, but it is not a guaranteed bound. All that is guaranteed is that at most ' + fmtPct(r.unionBound) + ' of requests exceed the summed ' + fmtMs(r.totalMs) + ' (each stage exceeds its value ' + fmtPct(r.tailPerStage, 1) + ' of the time' + (r.tail ? ', the fan-out ' + fmtPct(r.tail.probAnySlow) : '') + '). Network round trips are treated as fixed. Measure the end-to-end distribution to know the real percentile.';
    }

    function drawChart(r) {
      chartWrap.textContent = '';
      const W = 640;
      const left = 10;
      const right = 10;
      const rowH = 34;
      const rows = [{ title: 'Normal path: every stage at ' + pLabel(r.input.percentile), segs: r.items.map(function (it, i) { return { ms: it.ms, n: i + 1 }; }), total: r.totalMs }];
      if (r.retry) {
        const segs = [];
        r.items.forEach(function (it, i) {
          if (it.kind === 'stage' && i === r.retry.stageIndex) segs.push({ ms: r.retry.worstMs - (r.totalMs - it.ms), n: i + 1, retry: true });
          else segs.push({ ms: it.ms, n: i + 1 });
        });
        rows.push({ title: 'Worst case: ' + r.retry.attempts + ' attempts time out on stage ' + (r.retry.stageIndex + 1), segs: segs, total: r.retry.worstMs });
      }
      const maxMs = Math.max(r.targetMs, r.totalMs, r.retry ? r.retry.worstMs : 0) * 1.05 || 1;
      const scale = (W - left - right) / maxMs;
      const pitch = rowH + 48;
      const H = 34 + (rows.length - 1) * pitch + rowH + 36;
      const label = 'Stacked bar chart. ' + rows.map(function (row) { return row.title + ': ' + fmtMs(row.total) + ' against a target of ' + fmtMs(r.targetMs) + (row.total <= r.targetMs ? ', ' + fmtMs(r.targetMs - row.total) + ' headroom' : ', over by ' + fmtMs(row.total - r.targetMs)) + '.'; }).join(' ');
      const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': label });
      const defs = svg('defs');
      const hatch = svg('pattern', { id: uid + 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
      hatch.appendChild(svg('line', { x1: 0, y1: 0, x2: 0, y2: 6, style: 'stroke: var(--md-default-fg-color--light); stroke-width: 2' }));
      const cross = svg('pattern', { id: uid + 'cross', width: 6, height: 6, patternUnits: 'userSpaceOnUse' });
      cross.appendChild(svg('path', { d: 'M0,0 L6,6 M6,0 L0,6', style: 'stroke: var(--md-accent-fg-color); stroke-width: 1.5' }));
      defs.appendChild(hatch);
      defs.appendChild(cross);
      s.appendChild(defs);

      rows.forEach(function (row, ri) {
        const y = 34 + ri * pitch;
        s.appendChild(svg('text', { x: left, y: y - 10 }, row.title + ' = ' + fmtMs(row.total)));
        let x = left;
        row.segs.forEach(function (seg, i) {
          const w = Math.max(0, seg.ms * scale);
          const opacity = [1, 0.7, 0.45][i % 3];
          const rect = svg('rect', { x: x, y: y, width: w, height: rowH, style: 'fill: var(--md-primary-fg-color); fill-opacity: ' + opacity + '; stroke: var(--md-default-bg-color); stroke-width: 1' });
          s.appendChild(rect);
          if (seg.retry && w > 2) {
            s.appendChild(svg('rect', { x: x, y: y, width: w, height: rowH, style: 'fill: url(#' + uid + 'cross); fill-opacity: 0.6' }));
          }
          if (w >= 14) s.appendChild(svg('text', { x: x + w / 2, y: y + rowH + 13, 'text-anchor': 'middle' }, String(seg.n)));
          x += w;
        });
        const targetX = left + r.targetMs * scale;
        if (row.total <= r.targetMs) {
          const hw = targetX - x;
          if (hw > 0) {
            s.appendChild(svg('rect', { x: x, y: y, width: hw, height: rowH, style: 'fill: url(#' + uid + 'hatch); stroke: var(--md-default-fg-color--light); stroke-width: 1' }));
            if (hw > 90) s.appendChild(svg('text', { x: x + hw / 2, y: y + rowH / 2 + 4, 'text-anchor': 'middle' }, 'headroom ' + fmtMs(r.targetMs - row.total)));
          }
        } else {
          s.appendChild(svg('rect', { x: targetX, y: y, width: x - targetX, height: rowH, style: 'fill: url(#' + uid + 'cross)' }));
          s.appendChild(svg('text', { x: Math.min(W - right - 2, x), y: y + rowH + 13, 'text-anchor': 'end' }, 'over by ' + fmtMs(row.total - r.targetMs)));
        }
      });
      const tx = left + r.targetMs * scale;
      s.appendChild(svg('line', { x1: tx, y1: 20, x2: tx, y2: H - 16, style: 'stroke: var(--md-accent-fg-color); stroke-width: 2; stroke-dasharray: 5 3' }));
      s.appendChild(svg('text', { x: Math.min(tx, W - right - 2), y: H - 2, 'text-anchor': tx > W - 120 ? 'end' : 'middle' }, 'target ' + fmtMs(r.targetMs)));
      chartWrap.appendChild(s);
      chartWrap.appendChild(el('p', { class: 'atlas-viz__note', text: 'Numbers under the bars match the list below. The dashed line is the target' + (r.retry ? '; on the worst-case bar the retried stage is cross-hatched.' : '.') }));
    }

    buildForm();
    setPressed('p99-retry');
    render();
  }

  root.document.querySelectorAll('[data-viz="latency-budget-calculator"]').forEach(mount);
})(typeof window !== 'undefined' ? window : globalThis);
