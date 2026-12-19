/* Cache hit/miss explorer - Architecture Atlas interactive visualization. Simulated data only;
   runs entirely in the browser; sends nothing anywhere. Model: pure functions below, tested in
   tests/interactive/cache-hit-miss-explorer.test.js. */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------------------------------------
  // Model (pure, deterministic; no DOM, no clock, seeded randomness only)
  // ---------------------------------------------------------------------------------------------

  const POLICIES = ['lru', 'lfu', 'fifo'];
  const POLICY_NAMES = { lru: 'LRU (least recently used)', lfu: 'LFU (least frequently used)', fifo: 'FIFO (first in, first out)' };
  const LIMITS = {
    keys: [1, 300000],
    skew: [0, 2],
    slots: [1, 300000],
    ttlS: [1, 3600],
    readsPerS: [1, 500],
    updatesPerS: [0, 500],
    hitMs: [0, 1000],
    missMs: [0, 10000],
    durationS: [10, 1200],
    seed: [0, 4294967295],
  };

  // Defaults: Lab 02's AtlasMart sale-day burst (caching page and Lab 02).
  const DEFAULTS = {
    keys: 50000,
    skew: 1.0,
    slots: 5000,
    policy: 'lru',
    ttlS: 30,
    invalidate: true,
    readsPerS: 210,
    updatesPerS: 70,
    hitMs: 1,
    missMs: 20,
    coldStart: true,
    durationS: 600,
    seed: 2,
  };

  function copy(o) { return JSON.parse(JSON.stringify(o)); }

  function withDefaults(over) {
    const o = copy(DEFAULTS);
    Object.keys(over).forEach(function (k) { o[k] = over[k]; });
    return o;
  }

  const PRESETS = [
    {
      id: 'sale-day',
      label: 'Sale-day burst (Lab 02)',
      description: '50,000 shipments, Zipf skew 1.0, 210 reads/s, 70 scans/s, 5,000 slots, 30 s TTL with delete-on-write.',
      input: copy(DEFAULTS),
    },
    {
      id: 'small-long-ttl',
      label: 'Small cache, 1-hour TTL',
      description: 'Only 500 slots and a 3,600 s TTL, so eviction decides the hit ratio: compare LRU, LFU, and FIFO here.',
      input: withDefaults({ slots: 500, ttlS: 3600 }),
    },
    {
      id: 'ttl-only',
      label: 'TTL only, 600 s, no invalidation',
      description: 'A long TTL without delete-on-write: more hits, paid for in stale reads up to 10 minutes old.',
      input: withDefaults({ slots: 50000, ttlS: 600, invalidate: false }),
    },
    {
      id: 'average-day',
      label: 'Average day (caching page)',
      description: '300,000 shipments read about 4 times a day each (about 14 reads/s, no skew), 1.6 scans a day each: the 30 s TTL caches almost nothing.',
      input: withDefaults({ keys: 300000, skew: 0, slots: 300000, readsPerS: 14, updatesPerS: 5.6 }),
    },
  ];

  function clampNumber(value, lo, hi, fallback) {
    const n = typeof value === 'number' ? value : parseFloat(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(hi, Math.max(lo, n));
  }

  function clampInt(value, lo, hi, fallback) {
    return Math.round(clampNumber(value, lo, hi, fallback));
  }

  function bool(value, fallback) {
    if (value === undefined || value === null) return fallback;
    if (value === 'false' || value === '0' || value === 0) return false;
    return Boolean(value);
  }

  function normalize(input) {
    const s = input && typeof input === 'object' ? input : {};
    const d = DEFAULTS;
    return {
      keys: clampInt(s.keys, LIMITS.keys[0], LIMITS.keys[1], d.keys),
      skew: Math.round(clampNumber(s.skew, LIMITS.skew[0], LIMITS.skew[1], d.skew) * 100) / 100,
      slots: clampInt(s.slots, LIMITS.slots[0], LIMITS.slots[1], d.slots),
      policy: POLICIES.indexOf(s.policy) >= 0 ? s.policy : d.policy,
      ttlS: clampNumber(s.ttlS, LIMITS.ttlS[0], LIMITS.ttlS[1], d.ttlS),
      invalidate: bool(s.invalidate, d.invalidate),
      readsPerS: clampNumber(s.readsPerS, LIMITS.readsPerS[0], LIMITS.readsPerS[1], d.readsPerS),
      updatesPerS: clampNumber(s.updatesPerS, LIMITS.updatesPerS[0], LIMITS.updatesPerS[1], d.updatesPerS),
      hitMs: clampNumber(s.hitMs, LIMITS.hitMs[0], LIMITS.hitMs[1], d.hitMs),
      missMs: clampNumber(s.missMs, LIMITS.missMs[0], LIMITS.missMs[1], d.missMs),
      coldStart: bool(s.coldStart, d.coldStart),
      durationS: clampNumber(s.durationS, LIMITS.durationS[0], LIMITS.durationS[1], d.durationS),
      seed: clampInt(s.seed, LIMITS.seed[0], LIMITS.seed[1], d.seed),
    };
  }

  /** mulberry32: a small, fast, seeded PRNG returning floats in [0, 1). */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Cumulative Zipf-like popularity: P(rank i) proportional to 1 / i^s, i = 1..n. */
  function zipfCdf(n, s) {
    const cdf = new Float64Array(n);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += 1 / Math.pow(i + 1, s);
      cdf[i] = sum;
    }
    for (let i = 0; i < n; i++) cdf[i] /= sum;
    cdf[n - 1] = 1;
    return cdf;
  }

  function sampleCdf(cdf, u) {
    let lo = 0;
    let hi = cdf.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] > u) hi = mid; else lo = mid + 1;
    }
    return lo;
  }

  /** Share of reads that go to the k most popular keys. */
  function topShare(n, s, k) {
    const nn = clampInt(n, 1, LIMITS.keys[1], 1);
    const kk = clampInt(k, 0, nn, 0);
    if (kk === 0) return 0;
    return zipfCdf(nn, clampNumber(s, LIMITS.skew[0], LIMITS.skew[1], 1))[kk - 1];
  }

  // A cache of fixed capacity (entries). Entries hold { v: version, exp: expiry time }.
  // Expired entries stay in their slot until read or evicted (lazy expiry).
  function makeCache(capacity, policy) {
    const map = new Map(); // key -> entry; insertion order = recency (LRU) or age (FIFO)
    if (policy !== 'lfu') {
      return {
        size: function () { return map.size; },
        peek: function (k) { return map.get(k); },
        touch: function (k) {
          if (policy === 'lru') { const e = map.get(k); map.delete(k); map.set(k, e); }
        },
        del: function (k) { return map.delete(k); },
        // Returns 1 if an entry was evicted to make room.
        put: function (k, e) {
          let evicted = 0;
          if (map.has(k)) map.delete(k);
          else if (map.size >= capacity) { map.delete(map.keys().next().value); evicted = 1; }
          map.set(k, e);
          return evicted;
        },
      };
    }
    // LFU with frequency buckets; ties broken by least recently used within a frequency.
    const freq = new Map(); // key -> count
    const buckets = new Map(); // count -> Set of keys (insertion order = recency)
    let minFreq = 1;
    function addTo(f, k) {
      let b = buckets.get(f);
      if (!b) { b = new Set(); buckets.set(f, b); }
      b.add(k);
    }
    function removeFrom(f, k) {
      const b = buckets.get(f);
      if (b) { b.delete(k); if (b.size === 0) buckets.delete(f); }
    }
    function bump(k) {
      const f = freq.get(k);
      removeFrom(f, k);
      freq.set(k, f + 1);
      addTo(f + 1, k);
      if (f === minFreq && !buckets.has(f)) minFreq = f + 1;
    }
    return {
      size: function () { return map.size; },
      peek: function (k) { return map.get(k); },
      touch: function (k) { bump(k); },
      del: function (k) {
        if (!map.has(k)) return false;
        removeFrom(freq.get(k), k);
        freq.delete(k);
        return map.delete(k);
      },
      put: function (k, e) {
        if (map.has(k)) { map.set(k, e); bump(k); return 0; } // refreshed in place keeps its count
        let evicted = 0;
        if (map.size >= capacity) {
          while (!buckets.has(minFreq)) minFreq += 1;
          const victim = buckets.get(minFreq).values().next().value;
          removeFrom(minFreq, victim);
          freq.delete(victim);
          map.delete(victim);
          evicted = 1;
        }
        map.set(k, e);
        freq.set(k, 1);
        addTo(1, k);
        minFreq = 1;
        return evicted;
      },
    };
  }

  /**
   * Replays Poisson reads (Zipf-like keys) and Poisson updates (uniform keys) through a
   * cache-aside cache. With coldStart false, the same workload runs once unmeasured first.
   */
  function simulate(input) {
    const s = normalize(input);
    const rand = mulberry32(s.seed);
    const cdf = zipfCdf(s.keys, s.skew);
    const version = new Int32Array(s.keys);
    const commits = new Map(); // key -> commit times of versions 1, 2, ...
    const cache = makeCache(s.slots, s.policy);
    const warmS = s.coldStart ? 0 : s.durationS;
    const endS = warmS + s.durationS;
    const nBuckets = 20;
    const bucketS = s.durationS / nBuckets;
    const buckets = [];
    for (let i = 0; i < nBuckets; i++) buckets.push({ startS: i * bucketS, reads: 0, hits: 0 });

    let reads = 0, hits = 0, stale = 0, evictions = 0, updates = 0, staleSumS = 0, maxStaleS = 0;
    const R = s.readsPerS;
    const U = s.updatesPerS;
    const gap = function (rate) { return -Math.log(1 - rand()) / rate; };
    let nextRead = gap(R);
    let nextUpdate = U > 0 ? gap(U) : Infinity;

    while (true) {
      const isRead = nextRead <= nextUpdate;
      const t = isRead ? nextRead : nextUpdate;
      if (t >= endS) break;
      const measured = t >= warmS;
      if (isRead) {
        nextRead = t + gap(R);
        const k = sampleCdf(cdf, rand());
        const e = cache.peek(k);
        if (e !== undefined && e.exp > t) {
          cache.touch(k);
          if (measured) {
            reads++; hits++;
            const b = buckets[Math.min(nBuckets - 1, Math.floor((t - warmS) / bucketS))];
            b.reads++; b.hits++;
            if (e.v < version[k]) {
              stale++;
              const age = t - commits.get(k)[e.v];
              staleSumS += age;
              if (age > maxStaleS) maxStaleS = age;
            }
          }
        } else {
          const ev = cache.put(k, { v: version[k], exp: t + s.ttlS });
          if (measured) {
            reads++;
            evictions += ev;
            buckets[Math.min(nBuckets - 1, Math.floor((t - warmS) / bucketS))].reads++;
          }
        }
      } else {
        nextUpdate = t + gap(U);
        const k = Math.floor(rand() * s.keys);
        version[k] += 1;
        let list = commits.get(k);
        if (!list) { list = []; commits.set(k, list); }
        list.push(t);
        if (s.invalidate) cache.del(k);
        if (measured) updates++;
      }
    }

    const misses = reads - hits;
    const hitRatio = reads > 0 ? hits / reads : 0;
    buckets.forEach(function (b) { b.hitRatio = b.reads > 0 ? b.hits / b.reads : 0; });
    return {
      input: s,
      reads: reads,
      hits: hits,
      misses: misses,
      updates: updates,
      evictions: evictions,
      hitRatio: hitRatio,
      stale: stale,
      staleShare: reads > 0 ? stale / reads : 0,
      meanStalenessS: stale > 0 ? staleSumS / stale : 0,
      maxStalenessS: maxStaleS,
      dbReadsPerS: misses / s.durationS,
      writesPerS: updates / s.durationS,
      meanLatencyMs: s.hitMs + (1 - hitRatio) * s.missMs,
      buckets: buckets,
      bucketS: bucketS,
    };
  }

  /** The arithmetic model from the caching page and Lab 02, for a given hit ratio. */
  function arithmetic(readsPerS, hitRatio, hitMs, missMs) {
    const h = clampNumber(hitRatio, 0, 1, 0);
    return {
      dbReadsPerS: clampNumber(readsPerS, 0, Infinity, 0) * (1 - h),
      meanLatencyMs: clampNumber(hitMs, 0, Infinity, 0) + (1 - h) * clampNumber(missMs, 0, Infinity, 0),
    };
  }

  function pct(x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  function num(x, d) { return x.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }

  function summarize(r) {
    return 'Hit ratio ' + pct(r.hitRatio) + ': mean latency ' + num(r.meanLatencyMs, 2) + ' ms, ' +
      num(r.dbReadsPerS, 1) + ' database reads/s (plus ' + num(r.writesPerS, 1) + ' writes/s), ' +
      pct(r.staleShare, 2) + ' of reads stale.';
  }

  const model = {
    POLICIES: POLICIES,
    POLICY_NAMES: POLICY_NAMES,
    LIMITS: LIMITS,
    DEFAULTS: DEFAULTS,
    PRESETS: PRESETS,
    defaults: function () { return copy(DEFAULTS); },
    normalize: normalize,
    mulberry32: mulberry32,
    zipfCdf: zipfCdf,
    topShare: topShare,
    makeCache: makeCache,
    simulate: simulate,
    arithmetic: arithmetic,
    summarize: summarize,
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
    const uid = 'chm' + mountCount + '-';
    let state = model.defaults();
    const controls = {};

    container.textContent = '';
    container.appendChild(el('p', { class: 'atlas-viz__note', text: 'Simulated values: a seeded replay of ' + DEFAULTS.durationS + ' simulated seconds of AtlasMart-style traffic (Lab 02 assumptions). The same inputs always give the same numbers.' }));
    const form = el('div');
    container.appendChild(form);

    function field(key, label, attrs, hint) {
      const id = uid + key;
      const input = el('input', Object.assign({ id: id }, attrs));
      const wrap = el('div', { class: 'atlas-viz__control' });
      if (attrs.type === 'range') {
        const out = el('output', { for: id });
        const lab = el('label', { for: id });
        lab.appendChild(root.document.createTextNode(label + ': '));
        lab.appendChild(out);
        wrap.appendChild(lab);
        controls[key] = { input: input, out: out };
      } else if (attrs.type === 'checkbox') {
        wrap.appendChild(el('label', { for: id, text: label }));
        controls[key] = { input: input };
      } else {
        wrap.appendChild(el('label', { for: id, text: label }));
        controls[key] = { input: input };
      }
      wrap.appendChild(input);
      if (hint) wrap.appendChild(el('span', { class: 'atlas-viz__note', text: hint }));
      input.addEventListener(attrs.type === 'checkbox' ? 'change' : 'input', function () {
        state[key] = attrs.type === 'checkbox' ? input.checked : input.value;
        if (controls[key].out) controls[key].out.textContent = formatRange(key, input.value);
        setPressed('');
        scheduleRun();
      });
      return wrap;
    }

    function formatRange(key, v) {
      if (key === 'skew') return Number(v).toFixed(1) + (Number(v) === 0 ? ' (uniform)' : '');
      return String(v);
    }

    const fsW = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Workload' })]);
    fsW.appendChild(field('skew', 'Key skew (Zipf exponent)', { type: 'range', min: 0, max: 2, step: 0.1 }, '0 = every key equally popular; 1 or more = a few keys get most reads.'));
    fsW.appendChild(field('keys', 'Distinct keys (shipments)', { type: 'number', min: 1, max: LIMITS.keys[1], step: 1 }));
    fsW.appendChild(field('readsPerS', 'Reads per second', { type: 'number', min: 1, max: LIMITS.readsPerS[1], step: 1 }));
    fsW.appendChild(field('updatesPerS', 'Updates per second (spread over all keys)', { type: 'number', min: 0, max: LIMITS.updatesPerS[1], step: 0.1 }));
    form.appendChild(fsW);

    const fsC = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Cache' })]);
    fsC.appendChild(field('slots', 'Capacity (entries)', { type: 'number', min: 1, max: LIMITS.slots[1], step: 1 }));
    const polId = uid + 'policy';
    const pol = el('select', { id: polId });
    POLICIES.forEach(function (p) { pol.appendChild(el('option', { value: p, text: POLICY_NAMES[p] })); });
    pol.addEventListener('change', function () { state.policy = pol.value; setPressed(''); scheduleRun(); });
    controls.policy = { input: pol };
    fsC.appendChild(el('div', { class: 'atlas-viz__control' }, [el('label', { for: polId, text: 'Eviction policy' }), pol]));
    fsC.appendChild(field('ttlS', 'TTL (seconds)', { type: 'number', min: 1, max: LIMITS.ttlS[1], step: 1 }));
    fsC.appendChild(field('invalidate', 'Delete-on-write invalidation', { type: 'checkbox' }));
    fsC.appendChild(field('coldStart', 'Start with an empty (cold) cache', { type: 'checkbox' }, 'Unticked: the same traffic runs once first, unmeasured, so the cache starts warm.'));
    form.appendChild(fsC);

    const fsL = el('fieldset', { class: 'atlas-viz__controls' }, [el('legend', { text: 'Latency' })]);
    fsL.appendChild(field('hitMs', 'Cache read (hit) in ms', { type: 'number', min: 0, max: LIMITS.hitMs[1], step: 0.1 }));
    fsL.appendChild(field('missMs', 'Database read on a miss, in ms (added to the cache read)', { type: 'number', min: 0, max: LIMITS.missMs[1], step: 1 }));
    form.appendChild(fsL);

    const buttons = el('div', { class: 'atlas-viz__buttons', role: 'group', 'aria-label': 'Presets and reset' });
    const presetNote = el('p', { class: 'atlas-viz__note' });
    PRESETS.forEach(function (p) {
      const b = el('button', { type: 'button', text: p.label, 'aria-pressed': 'false', 'data-preset': p.id });
      b.addEventListener('click', function () {
        state = copy(p.input);
        syncControls();
        setPressed(p.id);
        presetNote.textContent = 'Preset: ' + p.description;
        run();
      });
      buttons.appendChild(b);
    });
    const reset = el('button', { type: 'button', text: 'Reset to defaults' });
    reset.addEventListener('click', function () {
      state = model.defaults();
      syncControls();
      setPressed('sale-day');
      presetNote.textContent = 'Defaults restored.';
      run();
    });
    buttons.appendChild(reset);
    container.appendChild(buttons);
    container.appendChild(presetNote);

    const summary = el('p', { class: 'atlas-viz__summary', 'aria-live': 'polite' });
    const chartWrap = el('div');
    const table = el('table', { class: 'atlas-viz__table' });
    const notes = el('ul', { class: 'atlas-viz__output' });
    const tableWrap = el('div', { style: 'overflow-x: auto', tabindex: '0', role: 'region', 'aria-label': 'Results table' }, [table]);
    container.appendChild(el('div', { class: 'atlas-viz__output' }, [summary, chartWrap, tableWrap, notes]));

    function setPressed(id) {
      buttons.querySelectorAll('button[data-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-preset') === id ? 'true' : 'false');
      });
    }

    function syncControls() {
      const s = normalize(state);
      Object.keys(controls).forEach(function (k) {
        const c = controls[k];
        if (c.input.type === 'checkbox') c.input.checked = Boolean(s[k]);
        else c.input.value = String(s[k]);
        if (c.out) c.out.textContent = formatRange(k, s[k]);
      });
    }

    let timer = 0;
    function scheduleRun() {
      if (timer) root.clearTimeout(timer);
      timer = root.setTimeout(function () { timer = 0; run(); }, 150);
    }

    function row(name, value) {
      return el('tr', {}, [el('th', { scope: 'row', text: name }), el('td', { text: value })]);
    }

    function run() {
      const r = simulate(state);
      const s = r.input;
      summary.textContent = summarize(r);
      drawChart(r);
      table.textContent = '';
      table.appendChild(el('caption', { text: 'Results over ' + num(s.durationS) + ' simulated seconds' + (s.coldStart ? ', starting cold' : ', after an equal unmeasured warm-up') }));
      const tb = el('tbody');
      tb.appendChild(row('Reads (hits / misses)', num(r.reads) + ' (' + num(r.hits) + ' / ' + num(r.misses) + ')'));
      tb.appendChild(row('Hit ratio', pct(r.hitRatio)));
      tb.appendChild(row('Mean read latency', num(s.hitMs, 1) + ' + (1 - ' + r.hitRatio.toFixed(3) + ') x ' + num(s.missMs) + ' = ' + num(r.meanLatencyMs, 2) + ' ms'));
      tb.appendChild(row('Database reads per second', num(r.dbReadsPerS, 1) + ' (= ' + num(s.readsPerS, 1) + ' x (1 - hit ratio))'));
      tb.appendChild(row('Database writes per second', num(r.writesPerS, 1)));
      tb.appendChild(row('Stale reads', num(r.stale) + ' (' + pct(r.staleShare, 2) + ' of reads)' + (r.stale ? '; mean age ' + num(r.meanStalenessS, 1) + ' s, max ' + num(r.maxStalenessS, 1) + ' s' : '')));
      tb.appendChild(row('Evictions', num(r.evictions)));
      table.appendChild(tb);

      notes.textContent = '';
      const perKeyUpdateS = s.updatesPerS > 0 ? s.keys / s.updatesPerS : Infinity;
      notes.appendChild(el('li', { text: 'Each key is updated on average every ' + (Number.isFinite(perKeyUpdateS) ? num(perKeyUpdateS) + ' s' : 'never') + ' (keys / updates per second); the TTL is ' + num(s.ttlS) + ' s.' + (s.invalidate ? ' Delete-on-write removes an entry when its key is updated, so hits are never stale in this model.' : ' Without invalidation a cached copy stays stale until its TTL ends, so staleness is bounded by the TTL.') }));
      notes.appendChild(el('li', { text: 'The 100 most popular keys receive ' + pct(topShare(s.keys, s.skew, Math.min(100, s.keys))) + ' of reads; a cache of ' + num(s.slots) + ' entries could hold keys that receive ' + pct(topShare(s.keys, s.skew, Math.min(s.slots, s.keys))) + ' of reads, but the TTL and updates cap the hit ratio below that.' }));
      if (s.slots < s.keys && r.evictions > 0) {
        notes.appendChild(el('li', { text: 'The cache is full and evicting (' + POLICY_NAMES[s.policy] + '): compare the other policies at this size.' }));
      }
    }

    function drawChart(r) {
      chartWrap.textContent = '';
      const W = 640, H = 252, L = 44, R = 10, T = 28, B = 40;
      const n = r.buckets.length;
      const bw = (W - L - R) / n;
      const y = function (v) { return T + (1 - v) * (H - T - B); };
      const first = r.buckets[0], last = r.buckets[n - 1];
      const aria = 'Bar chart of hit ratio in ' + n + ' consecutive ' + num(r.bucketS) + '-second windows. First window ' + pct(first.hitRatio) + ', last window ' + pct(last.hitRatio) + ', overall ' + pct(r.hitRatio) + '.';
      const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': aria });
      [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
        s.appendChild(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), style: 'stroke: var(--md-default-fg-color--lightest); stroke-width: 1' }));
        s.appendChild(svg('text', { x: L - 4, y: y(v) + 4, 'text-anchor': 'end' }, (v * 100) + '%'));
      });
      r.buckets.forEach(function (b, i) {
        const x = L + i * bw + 1;
        const h = y(0) - y(b.hitRatio);
        s.appendChild(svg('rect', { x: x, y: y(b.hitRatio), width: Math.max(1, bw - 2), height: Math.max(0, h), style: 'fill: var(--md-primary-fg-color); fill-opacity: 0.8' }));
        if (i === 0 || i === n - 1) s.appendChild(svg('text', { x: x + bw / 2 - 1, y: Math.max(T - 2, y(b.hitRatio) - 4), 'text-anchor': 'middle' }, pct(b.hitRatio, 0)));
      });
      s.appendChild(svg('line', { x1: L, x2: W - R, y1: y(r.hitRatio), y2: y(r.hitRatio), style: 'stroke: var(--md-accent-fg-color); stroke-width: 2; stroke-dasharray: 6 4' }));
      s.appendChild(svg('line', { x1: W - R - 150, x2: W - R - 124, y1: 10, y2: 10, style: 'stroke: var(--md-accent-fg-color); stroke-width: 2; stroke-dasharray: 6 4' }));
      s.appendChild(svg('text', { x: W - R, y: 14, 'text-anchor': 'end' }, 'overall ' + pct(r.hitRatio)));
      s.appendChild(svg('text', { x: L, y: H - 18 }, '0 s'));
      s.appendChild(svg('text', { x: W - R, y: H - 18, 'text-anchor': 'end' }, num(r.input.durationS) + ' s'));
      s.appendChild(svg('text', { x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle' }, 'Simulated time (' + num(r.bucketS) + '-second windows)'));
      chartWrap.appendChild(s);
      chartWrap.appendChild(el('p', { class: 'atlas-viz__note', text: 'Bars: hit ratio in each window. Dashed line: overall hit ratio. A cold start shows as low early bars.' }));
    }

    syncControls();
    setPressed('sale-day');
    run();
  }

  root.document.querySelectorAll('[data-viz="cache-hit-miss-explorer"]').forEach(mount);
})(typeof window !== 'undefined' ? window : globalThis);
