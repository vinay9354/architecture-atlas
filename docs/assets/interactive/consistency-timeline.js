/* Consistency timeline - Architecture Atlas interactive visualization. Simulated data only; runs
   entirely in the browser; sends nothing anywhere. Model: pure functions below, tested in
   tests/interactive/consistency-timeline.test.js. */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------------------------
  // Model (pure, deterministic; no DOM)
  // ---------------------------------------------------------------------------------------------

  const NODES = ['L', 'F1', 'F2'];
  const NODE_NAMES = { L: 'Leader', F1: 'Follower 1', F2: 'Follower 2' };
  const POLICIES = ['leader', 'any', 'ryw', 'quorum'];
  const POLICY_NAMES = {
    leader: 'Leader only',
    any: 'Any replica',
    ryw: 'Read-your-writes (session token)',
    quorum: 'Quorum (R and W)',
  };
  const READERS = ['writer', 'other'];
  const OLD = '12 Nov';
  const NEW = '14 Nov';
  const N = 3;
  const MAX_READS = 4;
  const LETTERS = ['A', 'B', 'C', 'D'];
  const LIMITS = { lagMs: [0, 5000], rttMs: [0, 500], readMs: [0, 5000], partitionAtMs: [0, 5000], rw: [1, 3] };

  // Defaults: the consistency page's two asynchronous followers (50 ms and 500 ms lag), the
  // 1-2 ms cross-zone round trip, and the delivery-date change from its Figure 1.
  const DEFAULTS = {
    policy: 'any',
    reader: 'writer',
    lagF1Ms: 50,
    lagF2Ms: 500,
    rttMs: 2,
    r: 2,
    w: 2,
    partition: false,
    partitionAtMs: 0,
    reads: [
      { t: 30, replica: 'F1' },
      { t: 100, replica: 'F1' },
      { t: 300, replica: 'F2' },
      { t: 800, replica: 'F2' },
    ],
  };

  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function withDefaults(over) {
    const o = copy(DEFAULTS);
    Object.keys(over).forEach(function (k) { o[k] = over[k]; });
    return o;
  }

  const PRESETS = [
    {
      id: 'any',
      label: 'Async followers, any replica',
      description: 'Followers apply the write 50 ms and 500 ms after the leader; reads go wherever the load balancer sends them.',
      input: copy(DEFAULTS),
    },
    {
      id: 'ryw',
      label: 'Read-your-writes token',
      description: 'The writer\'s session carries the write\'s log position; a replica that has not reached it forwards the read to the leader.',
      input: withDefaults({ policy: 'ryw' }),
    },
    {
      id: 'quorum',
      label: 'Quorum W = 2, R = 2',
      description: 'Leaderless style: the write counts once 2 of 3 nodes have it, and each read asks 2 nodes, so W + R = 4 > N = 3.',
      input: withDefaults({ policy: 'quorum', r: 2, w: 2 }),
    },
    {
      id: 'partition',
      label: 'Partition after the write',
      description: 'Just after the leader commits, the client and Follower 1 are cut off from the leader and Follower 2. Switch policies to see who answers.',
      input: withDefaults({ partition: true, partitionAtMs: 0 }),
    },
  ];

  function clampNumber(value, lo, hi, fallback) {
    const n = typeof value === 'number' ? value : parseFloat(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }
  function clampInt(value, lo, hi, fallback) { return Math.round(clampNumber(value, lo, hi, fallback)); }
  function bool(value, fallback) {
    if (value === undefined || value === null) return fallback;
    if (value === 'false' || value === '0' || value === 0) return false;
    return Boolean(value);
  }

  function normalize(input) {
    const s = input && typeof input === 'object' ? input : {};
    const d = DEFAULTS;
    let readsIn = Array.isArray(s.reads) ? s.reads.slice(0, MAX_READS) : copy(d.reads);
    if (readsIn.length === 0) readsIn = [copy(d.reads[0])];
    const reads = readsIn.map(function (rd, i) {
      const x = rd && typeof rd === 'object' ? rd : {};
      return {
        t: clampNumber(x.t, LIMITS.readMs[0], LIMITS.readMs[1], d.reads[i] ? d.reads[i].t : 0),
        replica: NODES.indexOf(x.replica) >= 0 ? x.replica : 'F1',
      };
    });
    return {
      policy: POLICIES.indexOf(s.policy) >= 0 ? s.policy : d.policy,
      reader: READERS.indexOf(s.reader) >= 0 ? s.reader : d.reader,
      lagF1Ms: clampNumber(s.lagF1Ms, LIMITS.lagMs[0], LIMITS.lagMs[1], d.lagF1Ms),
      lagF2Ms: clampNumber(s.lagF2Ms, LIMITS.lagMs[0], LIMITS.lagMs[1], d.lagF2Ms),
      rttMs: clampNumber(s.rttMs, LIMITS.rttMs[0], LIMITS.rttMs[1], d.rttMs),
      r: clampInt(s.r, LIMITS.rw[0], LIMITS.rw[1], d.r),
      w: clampInt(s.w, LIMITS.rw[0], LIMITS.rw[1], d.w),
      partition: bool(s.partition, d.partition),
      partitionAtMs: clampNumber(s.partitionAtMs, LIMITS.partitionAtMs[0], LIMITS.partitionAtMs[1], d.partitionAtMs),
      reads: reads,
    };
  }

  /**
   * When each node has applied the write (ms after the leader committed it at t = 0).
   * In a partition, Follower 1 (on the client's side) receives it only if it arrived first.
   */
  function applyTimes(s) {
    const times = { L: 0, F1: s.lagF1Ms, F2: s.lagF2Ms };
    if (s.partition && times.F1 > s.partitionAtMs) times.F1 = Infinity;
    return times;
  }

  /** Time the write counts as acknowledged: at once on the leader (asynchronous replication),
      or when the W-th node has applied it (quorum mode). Infinity if it never is. */
  function ackTime(s, times) {
    if (s.policy !== 'quorum') return 0;
    const sorted = NODES.map(function (n) { return times[n]; }).sort(function (a, b) { return a - b; });
    return sorted[s.w - 1];
  }

  function reachable(s, node, t) {
    return !s.partition || t < s.partitionAtMs || node === 'F1';
  }

  // Order used to pick the worst-case quorum read set: the nodes that applied the write last.
  function worstFirst(times) {
    return NODES.slice().sort(function (a, b) {
      if (times[b] !== times[a]) return times[b] > times[a] ? 1 : -1;
      return NODES.indexOf(b) - NODES.indexOf(a);
    });
  }

  function evaluateRead(s, times, ack, rd) {
    const t = rd.t;
    const has = function (node) { return times[node] <= t; };
    const res = { t: t, asked: rd.replica, servedBy: null, readSet: null, value: null, rtts: 0, status: '', note: '' };
    const serveFrom = function (node) {
      res.servedBy = node;
      res.value = has(node) ? NEW : OLD;
      res.rtts = node === 'F1' ? 0 : 1;
    };
    let target = rd.replica;
    if (!reachable(s, target, t)) {
      target = 'F1';
      res.note = NODE_NAMES[rd.replica] + ' is unreachable, so the read goes to Follower 1. ';
    }
    if (s.policy === 'leader') {
      res.note = '';
      if (!reachable(s, 'L', t)) {
        res.status = 'rejected';
        res.note = 'The leader is unreachable; the read fails rather than risk a stale answer (consistency chosen over availability).';
        return res;
      }
      serveFrom('L');
    } else if (s.policy === 'any' || (s.policy === 'ryw' && s.reader === 'other')) {
      serveFrom(target);
      if (s.policy === 'ryw') res.note += 'This client holds no session token, so any replica may answer. ';
    } else if (s.policy === 'ryw') {
      if (has(target)) {
        serveFrom(target);
        res.note += NODE_NAMES[target] + ' has reached the token\'s log position. ';
      } else if (reachable(s, 'L', t)) {
        serveFrom('L');
        res.rtts = 1;
        res.note += NODE_NAMES[target] + ' is behind the token, so the read is sent to the leader. ';
      } else {
        res.status = 'rejected';
        res.note += 'Follower 1 is behind the token and the leader is unreachable; the read fails rather than hide your write.';
        return res;
      }
    } else {
      // Quorum: R replies from reachable nodes; staleness shown for the worst-case read set.
      res.note = '';
      const reach = NODES.filter(function (n) { return reachable(s, n, t); });
      if (reach.length < s.r) {
        res.status = 'rejected';
        res.note = 'Only ' + reach.length + ' node' + (reach.length === 1 ? ' is' : 's are') + ' reachable but R = ' + s.r + '; the read fails (consistency chosen over availability).';
        return res;
      }
      const set = worstFirst(times).filter(function (n) { return reach.indexOf(n) >= 0; }).slice(0, s.r);
      res.readSet = set;
      res.servedBy = set.join('+');
      res.value = set.some(has) ? NEW : OLD;
      res.rtts = s.r === 1 ? 0 : 1;
    }
    if (res.value === NEW) {
      res.status = 'fresh';
    } else if (t < ack) {
      res.status = 'in progress';
      res.note += Number.isFinite(ack)
        ? 'The write is not acknowledged until ' + ack + ' ms, so returning the old value is allowed. '
        : 'The write never reaches W nodes, so it is never acknowledged and the old value is allowed. ';
    } else {
      res.status = 'stale';
    }
    res.note = res.note.trim();
    return res;
  }

  function compute(input) {
    const s = normalize(input);
    const times = applyTimes(s);
    const ack = ackTime(s, times);
    const order = s.reads.map(function (rd, i) { return i; }).sort(function (a, b) { return s.reads[a].t - s.reads[b].t || a - b; });
    const reads = s.reads.map(function (rd, i) {
      const res = evaluateRead(s, times, ack, rd);
      res.letter = LETTERS[i];
      res.extraMs = res.rtts * s.rttMs;
      return res;
    });
    // Monotonic reads and read-your-writes, checked in time order for this client.
    let seenNew = false;
    order.forEach(function (i) {
      const res = reads[i];
      if (res.value === NEW) seenNew = true;
      else if (res.value === OLD && seenNew) {
        res.backwards = true;
        res.note = (res.note ? res.note + ' ' : '') + 'Went backwards: an earlier read already returned ' + NEW + ' (monotonic reads violated).';
      }
      if (res.status === 'stale' && s.reader === 'writer') {
        res.note = (res.note ? res.note + ' ' : '') + 'The writer does not see its own write (read-your-writes violated).';
      }
    });
    const count = function (st) { return reads.filter(function (r) { return r.status === st; }).length; };
    const quorumOverlap = s.r + s.w > N;
    const writeMs = s.rttMs + (Number.isFinite(ack) ? ack : 0);
    const extras = reads.filter(function (r) { return r.status !== 'rejected'; }).map(function (r) { return r.extraMs; });
    const result = {
      input: s,
      applyTimes: times,
      ackMs: ack,
      acknowledged: Number.isFinite(ack),
      writeLatencyMs: Number.isFinite(ack) ? writeMs : null,
      quorumOverlap: quorumOverlap,
      reads: reads,
      fresh: count('fresh'),
      stale: count('stale'),
      inProgress: count('in progress'),
      rejected: count('rejected'),
      backwards: reads.filter(function (r) { return r.backwards; }).length,
      maxExtraReadMs: extras.length ? Math.max.apply(null, extras) : 0,
      minExtraReadMs: extras.length ? Math.min.apply(null, extras) : 0,
    };
    result.pacelc = pacelc(s, result);
    result.summary = summarize(result);
    return result;
  }

  function pacelc(s, r) {
    let p;
    if (s.policy === 'leader') p = 'PC: the minority side refuses reads during a partition';
    else if (s.policy === 'any') p = 'PA: every reachable replica answers, possibly with stale data';
    else if (s.policy === 'ryw') p = s.reader === 'writer' ? 'PC for the writer (it refuses rather than hide your write), PA for everyone else' : 'PA: without a token this client is served like any replica';
    else p = s.r === 1 ? 'PA for reads: one reachable node is enough to answer' : 'PC for reads: a minority side cannot gather R = ' + s.r + ' replies';
    let e;
    const rtt = s.rttMs;
    if (s.policy === 'leader') e = 'EC: every read pays a round trip to the leader (' + rtt + ' ms here)';
    else if (s.policy === 'any') e = 'EL: reads use the nearest replica (0 ms extra when it is local)';
    else if (s.policy === 'ryw') e = 'EL most of the time: only reads that find their replica behind pay the extra ' + rtt + ' ms to the leader';
    else e = (s.r > 1 || s.w > 1 ? 'EC: ' : 'EL: ') + 'reads wait for ' + s.r + ' repl' + (s.r === 1 ? 'y' : 'ies') + ' (' + (s.r > 1 ? rtt : 0) + ' ms extra) and the write waits for ' + s.w + ' node' + (s.w === 1 ? '' : 's') + (r.acknowledged ? ' (acknowledged ' + r.writeLatencyMs + ' ms after it was sent)' : ' (never acknowledged)');
    return { partition: p, normal: e };
  }

  function summarize(r) {
    const s = r.input;
    const parts = [POLICY_NAMES[s.policy] + (s.policy === 'quorum' ? ' (W = ' + s.w + ', R = ' + s.r + ', W + R ' + (r.quorumOverlap ? '> ' : '<= ') + N + ')' : '') + ':'];
    parts.push(r.fresh + ' of ' + r.reads.length + ' reads fresh');
    const extra = [];
    if (r.stale) extra.push(r.stale + ' stale');
    if (r.inProgress) extra.push(r.inProgress + ' during the write (old value allowed)');
    if (r.rejected) extra.push(r.rejected + ' rejected');
    let text = parts.join(' ') + (extra.length ? ', ' + extra.join(', ') : '') + '.';
    if (r.backwards) text += ' ' + r.backwards + ' went backwards.';
    if (s.partition) text += ' Partition from ' + s.partitionAtMs + ' ms.';
    return text;
  }

  const model = {
    NODES: NODES, NODE_NAMES: NODE_NAMES, POLICIES: POLICIES, POLICY_NAMES: POLICY_NAMES, READERS: READERS,
    OLD: OLD, NEW: NEW, N: N, MAX_READS: MAX_READS, LIMITS: LIMITS, DEFAULTS: DEFAULTS, PRESETS: PRESETS,
    defaults: function () { return copy(DEFAULTS); },
    normalize: normalize, applyTimes: applyTimes, ackTime: ackTime, compute: compute,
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

  function mount(container) {
    mountCount += 1;
    const uid = 'ct' + mountCount + '-';
    let state = model.defaults();
    const controls = {};

    container.textContent = '';
    container.appendChild(el('p', { class: 'atlas-viz__note', text: 'Simulated values: one client changes a delivery date from ' + OLD + ' to ' + NEW + ' at 0 ms, then reads it four times. Three nodes: a leader and two asynchronous followers in different zones; the client sits in Follower 1\'s zone.' }));
    const form = el('div');
    container.appendChild(form);

    function numberField(key, label, attrs, hint) {
      const id = uid + key;
      const input = el('input', Object.assign({ type: 'number', id: id, inputmode: 'decimal' }, attrs));
      input.addEventListener('input', function () { state[key] = input.value; edited(); });
      controls[key] = input;
      const wrap = el('div', { class: 'atlas-viz__control' }, [el('label', { for: id, text: label }), input]);
      if (hint) wrap.appendChild(el('span', { class: 'atlas-viz__note', text: hint }));
      return wrap;
    }

    function selectField(key, label, options) {
      const id = uid + key;
      const sel = el('select', { id: id });
      options.forEach(function (o) { sel.appendChild(el('option', { value: o[0], text: o[1] })); });
      sel.addEventListener('change', function () { state[key] = sel.value; edited(); });
      controls[key] = sel;
      return el('div', { class: 'atlas-viz__control' }, [el('label', { for: id, text: label }), sel]);
    }

    const fsP = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Read policy' })]);
    fsP.appendChild(selectField('policy', 'Where reads go', POLICIES.map(function (p) { return [p, POLICY_NAMES[p]]; })));
    fsP.appendChild(selectField('reader', 'Who reads', [['writer', 'The writing client (has the token)'], ['other', 'Another client (no token)']]));
    const wrapW = selectField('w', 'Quorum: W (nodes that must have the write)', [['1', '1'], ['2', '2'], ['3', '3']]);
    const wrapR = selectField('r', 'Quorum: R (nodes each read asks)', [['1', '1'], ['2', '2'], ['3', '3']]);
    fsP.appendChild(wrapW);
    fsP.appendChild(wrapR);
    form.appendChild(fsP);

    const fsR = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Replication and network' })]);
    fsR.appendChild(numberField('lagF1Ms', 'Follower 1 replication lag (ms)', { min: 0, max: LIMITS.lagMs[1], step: 1 }));
    fsR.appendChild(numberField('lagF2Ms', 'Follower 2 replication lag (ms)', { min: 0, max: LIMITS.lagMs[1], step: 1 }));
    fsR.appendChild(numberField('rttMs', 'Cross-zone round trip (ms)', { min: 0, max: LIMITS.rttMs[1], step: 0.5 }, 'AtlasMart assumption: 1-2 ms; across regions, tens of ms.'));
    form.appendChild(fsR);

    const fsX = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Partition' })]);
    const pId = uid + 'partition';
    const pBox = el('input', { type: 'checkbox', id: pId });
    pBox.addEventListener('change', function () { state.partition = pBox.checked; edited(); });
    controls.partition = pBox;
    fsX.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: pId, text: 'Cut the client and Follower 1 off from the leader and Follower 2' }), pBox]));
    fsX.appendChild(numberField('partitionAtMs', 'Partition starts at (ms)', { min: 0, max: LIMITS.partitionAtMs[1], step: 1 }));
    form.appendChild(fsX);

    const fsD = el('fieldset', {}, [el('legend', { text: 'Reads (time after the write, and the replica the load balancer picks)' })]);
    const readInputs = [];
    for (let i = 0; i < MAX_READS; i++) {
      const row = el('div', { class: 'atlas-viz__controls' });
      const tId = uid + 'rt' + i;
      const rId = uid + 'rr' + i;
      const tIn = el('input', { type: 'number', id: tId, min: 0, max: LIMITS.readMs[1], step: 1, inputmode: 'decimal' });
      const rSel = el('select', { id: rId });
      NODES.forEach(function (n) { rSel.appendChild(el('option', { value: n, text: NODE_NAMES[n] })); });
      tIn.addEventListener('input', function () { state.reads[i].t = tIn.value; edited(); });
      rSel.addEventListener('change', function () { state.reads[i].replica = rSel.value; edited(); });
      row.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: tId, text: 'Read ' + LETTERS[i] + ' at (ms)' }), tIn]));
      row.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: rId, text: 'Read ' + LETTERS[i] + ' replica picked' }), rSel]));
      readInputs.push({ t: tIn, r: rSel });
      fsD.appendChild(row);
    }
    fsD.appendChild(el('p', { class: 'atlas-viz__note', text: 'The picked replica is used by "Any replica" and as the first choice for "Read-your-writes". Quorum reads ignore it and show the worst-case set of R nodes.' }));
    form.appendChild(fsD);

    const buttons = el('div', { class: 'atlas-viz__buttons', role: 'group', 'aria-label': 'Presets and reset' });
    const presetNote = el('p', { class: 'atlas-viz__note' });
    PRESETS.forEach(function (p) {
      const b = el('button', { type: 'button', text: p.label, 'aria-pressed': 'false', 'data-preset': p.id });
      b.addEventListener('click', function () {
        state = copy(p.input);
        sync();
        setPressed(p.id);
        presetNote.textContent = 'Preset: ' + p.description;
        render();
      });
      buttons.appendChild(b);
    });
    const reset = el('button', { type: 'button', text: 'Reset to defaults' });
    reset.addEventListener('click', function () {
      state = model.defaults();
      sync();
      setPressed('any');
      presetNote.textContent = 'Defaults restored.';
      render();
    });
    buttons.appendChild(reset);
    container.appendChild(buttons);
    container.appendChild(presetNote);

    const summary = el('p', { class: 'atlas-viz__summary', 'aria-live': 'polite' });
    const chartWrap = el('div');
    const table = el('table', { class: 'atlas-viz__table' });
    const notes = el('ul', { class: 'atlas-viz__output' });
    const tableWrap = el('div', { style: 'overflow-x: auto', tabindex: '0', role: 'region', 'aria-label': 'Read results table (scrolls sideways on narrow screens)' }, [table]);
    container.appendChild(el('div', { class: 'atlas-viz__output' }, [summary, chartWrap, tableWrap, notes]));

    function setPressed(id) {
      buttons.querySelectorAll('button[data-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-preset') === id ? 'true' : 'false');
      });
    }

    function sync() {
      const s = normalize(state);
      state = s;
      ['policy', 'reader', 'lagF1Ms', 'lagF2Ms', 'rttMs', 'partitionAtMs'].forEach(function (k) { controls[k].value = String(s[k]); });
      controls.w.value = String(s.w);
      controls.r.value = String(s.r);
      controls.partition.checked = s.partition;
      s.reads.forEach(function (rd, i) { readInputs[i].t.value = String(rd.t); readInputs[i].r.value = rd.replica; });
    }

    function edited() {
      setPressed('');
      render();
    }

    function render() {
      const r = compute(state);
      const s = r.input;
      const q = s.policy === 'quorum';
      controls.w.disabled = !q;
      controls.r.disabled = !q;
      controls.partitionAtMs.disabled = !s.partition;
      summary.textContent = r.summary;
      drawTimeline(r);

      table.textContent = '';
      table.appendChild(el('caption', { text: 'What each read returned (latest acknowledged value: ' + NEW + (r.acknowledged ? (r.ackMs > 0 ? ', from ' + r.ackMs + ' ms' : '') : ', never acknowledged') + ')' }));
      const head = el('tr');
      ['Read', 'At', 'Served by', 'Returned', 'Result', 'Extra network', 'Why'].forEach(function (h) { head.appendChild(el('th', { scope: 'col', text: h })); });
      table.appendChild(el('thead', {}, [head]));
      const tb = el('tbody');
      r.reads.forEach(function (rd) {
        const served = rd.servedBy ? rd.servedBy.split('+').map(function (n) { return NODE_NAMES[n]; }).join(' + ') + (rd.readSet ? ' (worst case)' : '') : 'none';
        tb.appendChild(el('tr', {}, [
          el('th', { scope: 'row', text: rd.letter }),
          el('td', { text: rd.t + ' ms' }),
          el('td', { text: served }),
          el('td', { text: rd.value || 'error' }),
          el('td', { text: rd.status + (rd.backwards ? ', went backwards' : '') }),
          el('td', { text: rd.status === 'rejected' ? 'n/a' : rd.extraMs + ' ms' }),
          el('td', { text: rd.note || (rd.status === 'fresh' ? 'The node' + (rd.readSet && rd.readSet.length > 1 ? 's' : '') + ' asked had applied the write.' : 'The node asked had not applied the write yet.') }),
        ]));
      });
      table.appendChild(tb);

      notes.textContent = '';
      if (q) {
        notes.appendChild(el('li', { text: 'W + R = ' + (s.w + s.r) + (r.quorumOverlap ? ' > ' : ' <= ') + N + ': ' + (r.quorumOverlap ? 'every read set overlaps the write set, so once the write is acknowledged every read can find it (the reader picks the highest version).' : 'a read set can miss every node that has the write, so acknowledged writes can be invisible.') }));
      }
      notes.appendChild(el('li', { text: 'Write: ' + (r.acknowledged ? 'acknowledged to the client after ' + r.writeLatencyMs + ' ms (' + s.rttMs + ' ms round trip to the leader' + (r.ackMs > 0 ? ' + ' + r.ackMs + ' ms waiting for W = ' + s.w + ' nodes to apply it' : '') + ').' : 'never acknowledged: fewer than W = ' + s.w + ' nodes ever receive it.') }));
      notes.appendChild(el('li', { text: 'If partitioned: ' + r.pacelc.partition + '.' }));
      notes.appendChild(el('li', { text: 'Else (normal operation): ' + r.pacelc.normal + '.' }));
    }

    function drawTimeline(r) {
      chartWrap.textContent = '';
      const s = r.input;
      const W = 660, L = 92, R = 16, T = 26, laneH = 54;
      const lanes = ['client', 'L', 'F1', 'F2'];
      const H = T + lanes.length * laneH + 30;
      const finite = [s.lagF1Ms, s.lagF2Ms].concat(s.reads.map(function (x) { return x.t; }));
      if (s.partition) finite.push(s.partitionAtMs);
      const maxT = Math.max(1000, Math.ceil(Math.max.apply(null, finite) * 1.1 / 100) * 100);
      const x = function (t) { return L + (Math.min(t, maxT) / maxT) * (W - L - R); };
      const laneY = function (name) { return T + lanes.indexOf(name) * laneH + laneH / 2; };
      const aria = 'Timeline from 0 to ' + maxT + ' ms. ' + 'Write of ' + NEW + ' on the leader at 0 ms. ' +
        'Follower 1 ' + (Number.isFinite(r.applyTimes.F1) ? 'applies it at ' + r.applyTimes.F1 + ' ms' : 'never receives it') + '; Follower 2 applies it at ' + r.applyTimes.F2 + ' ms. ' +
        r.reads.map(function (rd) { return 'Read ' + rd.letter + ' at ' + rd.t + ' ms: ' + (rd.value || 'rejected') + ', ' + rd.status + '.'; }).join(' ');
      const g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': aria });
      const defs = svg('defs');
      const hatch = svg('pattern', { id: uid + 'hatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
      hatch.appendChild(svg('line', { x1: 0, y1: 0, x2: 0, y2: 7, style: 'stroke: var(--md-accent-fg-color); stroke-width: 2' }));
      defs.appendChild(hatch);
      g.appendChild(defs);

      // Axis
      for (let t = 0; t <= maxT; t += maxT / 5) {
        g.appendChild(svg('line', { x1: x(t), x2: x(t), y1: T - 6, y2: H - 30, style: 'stroke: var(--md-default-fg-color--lightest); stroke-width: 1' }));
        g.appendChild(svg('text', { x: x(t), y: H - 14, 'text-anchor': t >= maxT ? 'end' : 'middle' }, Math.round(t) + ' ms'));
      }
      // Partition band on the client and Follower 1 lanes
      if (s.partition) {
        const px = x(s.partitionAtMs);
        const top = laneY('client') - laneH / 2 + 4;
        g.appendChild(svg('rect', { x: px, y: top, width: W - R - px, height: laneH - 8, style: 'fill: url(#' + uid + 'hatch); fill-opacity: 0.35' }));
        g.appendChild(svg('rect', { x: px, y: laneY('F1') - laneH / 2 + 4, width: W - R - px, height: laneH - 8, style: 'fill: url(#' + uid + 'hatch); fill-opacity: 0.35' }));
        g.appendChild(svg('text', { x: W - R - 4, y: laneY('F1') + laneH / 2 - 8, 'text-anchor': 'end' }, 'partitioned from leader and Follower 2'));
      }
      lanes.forEach(function (name) {
        const y = laneY(name);
        g.appendChild(svg('text', { x: 4, y: y + 4 }, name === 'client' ? 'Client' : NODE_NAMES[name]));
        if (name !== 'client') {
          const at = r.applyTimes[name];
          // Old value: dashed line; new value: solid line.
          g.appendChild(svg('line', { x1: L, x2: x(Number.isFinite(at) ? at : maxT), y1: y, y2: y, style: 'stroke: var(--md-default-fg-color--light); stroke-width: 2; stroke-dasharray: 4 4' }));
          if (Number.isFinite(at)) {
            g.appendChild(svg('line', { x1: x(at), x2: W - R, y1: y, y2: y, style: 'stroke: var(--md-primary-fg-color); stroke-width: 4' }));
            if (name !== 'L') {
              g.appendChild(svg('rect', { x: x(at) - 5, y: y - 5, width: 10, height: 10, transform: 'rotate(45 ' + x(at) + ' ' + y + ')', style: 'fill: var(--md-primary-fg-color)' }));
              g.appendChild(svg('text', { x: x(at) + 8, y: y - 10 }, 'applied at ' + at + ' ms'));
            }
          } else {
            g.appendChild(svg('text', { x: L + 4, y: y - 10 }, 'never receives the write'));
          }
        }
      });
      // Write
      g.appendChild(svg('circle', { cx: x(0), cy: laneY('L'), r: 6, style: 'fill: var(--md-accent-fg-color)' }));
      g.appendChild(svg('text', { x: x(0) + 9, y: laneY('L') - 10 }, 'write ' + NEW + ' at 0 ms'));
      if (s.policy === 'quorum' && r.acknowledged && r.ackMs > 0) {
        g.appendChild(svg('line', { x1: x(r.ackMs), x2: x(r.ackMs), y1: T - 6, y2: H - 30, style: 'stroke: var(--md-accent-fg-color); stroke-width: 1.5; stroke-dasharray: 2 3' }));
        g.appendChild(svg('text', { x: x(r.ackMs) + 3, y: T - 10 }, 'W = ' + s.w + ' acknowledged at ' + r.ackMs + ' ms'));
      }
      // Reads: a letter on the client lane, and a marker on each node that answered.
      r.reads.forEach(function (rd) {
        const cx = x(rd.t);
        const cy = laneY('client');
        g.appendChild(svg('text', { x: cx, y: cy - 8, 'text-anchor': 'middle' }, rd.letter));
        const mark = rd.status === 'fresh' ? 'ok' : rd.status === 'rejected' ? 'x' : rd.status === 'stale' ? 'stale' : 'old';
        g.appendChild(svg('text', { x: cx, y: cy + 14, 'text-anchor': 'middle' }, mark));
        if (rd.servedBy) {
          rd.servedBy.split('+').forEach(function (n) {
            g.appendChild(svg('line', { x1: cx, x2: cx, y1: cy + 18, y2: laneY(n) - 7, style: 'stroke: var(--md-default-fg-color--light); stroke-width: 1' }));
            g.appendChild(svg('circle', { cx: cx, cy: laneY(n), r: 6, style: rd.value === NEW ? 'fill: var(--md-primary-fg-color)' : 'fill: var(--md-default-bg-color); stroke: var(--md-accent-fg-color); stroke-width: 2' }));
          });
        }
      });
      chartWrap.appendChild(g);
      chartWrap.appendChild(el('p', { class: 'atlas-viz__note', text: 'Dashed line: node still holds ' + OLD + '. Solid line: node has ' + NEW + '. Under each read letter: ok (fresh), stale, old (allowed while the write is in progress), or x (rejected). Filled circle: the node answered with the new value; hollow circle: the old value. Hatched: cut off by the partition.' }));
    }

    sync();
    setPressed('any');
    render();
  }

  root.document.querySelectorAll('[data-viz="consistency-timeline"]').forEach(mount);
})(typeof window !== 'undefined' ? window : globalThis);
