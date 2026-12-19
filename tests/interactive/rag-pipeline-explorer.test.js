'use strict';
// Tests for the RAG pipeline explorer model (docs/assets/interactive/rag-pipeline-explorer.js).
// The default numbers here are the ones printed in the page's worked example.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const m = require(path.join(__dirname, '..', '..', 'docs', 'assets', 'interactive', 'rag-pipeline-explorer.js'));

test('defaults reproduce the worked example', () => {
  const r = m.run(m.DEFAULTS);
  assert.equal(r.chunkCount, 15);
  assert.equal(r.candidates, 12);
  assert.deepEqual(r.questionTerms, ['customer', 'return', 'ear', 'headphone', 'hygiene', 'seal', 'broken']);
  assert.deepEqual(r.rows.map((x) => x.id), [
    'returns-policy#2', 'returns-policy#3', 'returns-policy#1', 'order-changes#2', 'refund-timing#1'
  ]);
  assert.deepEqual(r.rows.map((x) => Number(x.bm25.toFixed(2))), [9.16, 7.84, 1.43, 1.31, 1.27]);
  assert.deepEqual(r.rows.map((x) => x.tokens), [42, 25, 42, 31, 42]);
  assert.deepEqual(r.rows.map((x) => x.answerWords), [25, 11, 0, 0, 0]);
  assert.ok(r.rows.every((x) => x.included));
  assert.equal(r.used, 182);
  assert.equal(r.answer.words, 31);
  assert.equal(r.answer.start, 50);
  assert.equal(r.answer.end, 81);
  assert.equal(r.answer.intactInIndex, false);
  assert.equal(r.answer.status, 'partial');
  assert.equal(r.answer.coveredWords, 31);
  assert.deepEqual(r.answer.chunksHolding, ['returns-policy#2', 'returns-policy#3']);
  assert.match(r.summary, /25 of 31/);
  assert.match(r.prompt, /<source id="S1" chunk="returns-policy#2">/);
  assert.match(r.prompt, /\[QUESTION\]\nCan a customer return in-ear headphones/);
});

test('returns-policy chunk ranges at the defaults', () => {
  const chunks = m.chunkCorpus(m.DEFAULTS).filter((c) => c.doc === 'returns-policy');
  assert.deepEqual(chunks.map((c) => [c.start, c.end]), [[0, 40], [35, 75], [70, 93]]);
});

test('sentence-aware chunking keeps the answer whole', () => {
  const r = m.run({ ...m.DEFAULTS, strategy: 'sentence' });
  assert.equal(r.chunkCount, 17);
  assert.equal(r.rows[0].id, 'returns-policy#3');
  assert.equal(Number(r.rows[0].bm25.toFixed(2)), 12.48);
  assert.equal(r.rows[0].answerWords, 31);
  assert.equal(r.answer.status, 'intact');
  assert.equal(r.answer.intactRank, 1);
  assert.equal(r.used, 145);
});

test('more overlap does not protect a sentence longer than the overlap', () => {
  const r = m.run({ ...m.DEFAULTS, overlap: 10 });
  assert.equal(r.answer.intactInIndex, false);
  assert.equal(r.answer.bestWords, 21);
  assert.equal(r.used, 197);
});

test('big chunks with a tight budget drop whole chunks', () => {
  const r = m.run({ ...m.DEFAULTS, size: 80, overlap: 10 });
  assert.equal(r.chunkCount, 8);
  assert.deepEqual(r.rows.map((x) => x.included), [true, true, true, false, false]);
  assert.equal(r.used, 189);
  assert.equal(r.answer.bestWords, 30);
});

test('synonym-only question retrieves nothing', () => {
  const r = m.run({ ...m.DEFAULTS, questionId: 'q4' });
  assert.equal(r.rows.length, 0);
  assert.equal(r.answer.status, 'missed');
  assert.match(r.summary, /no source found/);
  assert.match(r.prompt, /\(none: no source found\)/);
});

test('fixed chunk count follows 1 + ceil((n - size) / stride)', () => {
  assert.equal(m.chunkFixed(2000, 400, 50).length, 6);
  assert.deepEqual(m.chunkFixed(2000, 400, 50)[5], { start: 1750, end: 2000 });
  assert.equal(m.chunkFixed(30, 40, 5).length, 1);
  assert.equal(m.chunkFixed(0, 40, 5).length, 0);
  assert.equal(m.chunkFixed(40, 40, 5).length, 1);
  assert.equal(m.chunkFixed(41, 40, 5).length, 2);
});

test('a span of overlap + 1 words always fits in one fixed chunk', () => {
  const size = 40;
  const overlap = 5;
  const n = 300;
  const chunks = m.chunkFixed(n, size, overlap);
  for (let a = 0; a + overlap + 1 <= n; a++) {
    assert.ok(chunks.some((c) => c.start <= a && c.end >= a + overlap + 1), `span at ${a}`);
  }
  // ...but overlap + 2 words can be cut.
  assert.ok(!chunks.some((c) => c.start <= 34 && c.end >= 41));
});

test('sentence-aware chunks never cross a section and respect the maximum', () => {
  for (const size of [10, 25, 40, 120]) {
    m.CORPUS.forEach((doc) => {
      const p = m.parseDoc(doc);
      const ranges = m.chunkSentenceAware(p, size);
      ranges.forEach((r) => {
        assert.ok(r.end - r.start <= size, `${doc.id} ${size}`);
        const sec = p.words[r.start].section;
        assert.equal(p.words[r.end - 1].section, sec);
      });
      // contiguous cover of the whole document
      assert.equal(ranges[0].start, 0);
      assert.equal(ranges[ranges.length - 1].end, p.words.length);
      for (let i = 1; i < ranges.length; i++) assert.equal(ranges[i].start, ranges[i - 1].end);
    });
  }
});

test('BM25 matches the page formula on a small example', () => {
  // idf with N = 30 snippets, n = 1: ln(1 + 29.5 / 1.5) = 3.03 (retrieval page worked example)
  assert.equal(Number(m.idf(30, 1).toFixed(2)), 3.03);
  const chunks = [
    { terms: ['refund', 'card'] },
    { terms: ['delivery', 'window'] }
  ];
  const s = m.bm25(['refund'], chunks);
  // avgdl = 2, |D| = 2 -> norm 1, tf = 1 -> factor 1; idf = ln(1 + 1.5 / 1.5) = ln 2
  assert.ok(Math.abs(s[0] - Math.log(2)) < 1e-12);
  assert.equal(s[1], 0);
  assert.deepEqual(m.bm25(['x'], []), []);
});

test('rerank score is in [0, 1.5] and zero for an empty query', () => {
  const chunks = m.chunkCorpus({ ...m.DEFAULTS, strategy: 'sentence' });
  const q = m.terms(m.QUESTIONS[0].text);
  chunks.forEach((c) => {
    const v = m.rerankScore(q, c);
    assert.ok(v >= 0 && v <= 1.5);
  });
  assert.equal(m.rerankScore([], chunks[0]), 0);
  const r = m.run({ ...m.DEFAULTS, rerank: true });
  assert.ok(r.rows.every((x) => typeof x.rerank === 'number'));
  for (let i = 1; i < r.rows.length; i++) assert.ok(r.rows[i - 1].rerank >= r.rows[i].rerank);
});

test('packContext keeps whole chunks in rank order', () => {
  const c = (w) => ({ words: w });
  const p = m.packContext([c(40), c(100), c(10)], 120);
  assert.deepEqual(p.rows.map((x) => x.included), [true, false, false]);
  assert.equal(p.used, 42);
  assert.deepEqual(m.packContext([], 100).rows, []);
});

test('terms: stopwords, single letters, and suffixes', () => {
  assert.deepEqual(m.terms("The customer's refunds were returned"), ['customer', 'refund', 'return']);
  assert.equal(m.stem('business'), 'business');
  assert.equal(m.stem('deliveries'), 'delivery');
  assert.equal(m.stem('missing'), 'miss');
  assert.deepEqual(m.terms(''), []);
});

test('settings are clamped', () => {
  const s = m.clampSettings({ size: 5000, overlap: 999, topK: -3, budget: 'abc', strategy: 'zzz', questionId: 'nope', rerank: 'yes' });
  assert.equal(s.size, 120);
  assert.equal(s.overlap, 60);
  assert.equal(s.topK, 1);
  assert.equal(s.budget, m.DEFAULTS.budget);
  assert.equal(s.strategy, 'fixed');
  assert.equal(s.questionId, 'q1');
  assert.equal(s.rerank, false);
  const t = m.clampSettings({ size: 3, overlap: 4, topK: 99, budget: 1 });
  assert.equal(t.size, 10);
  assert.equal(t.overlap, 4);
  assert.equal(t.topK, 10);
  assert.equal(t.budget, 20);
  assert.equal(m.clampSettings({ size: 11, overlap: 9 }).overlap, 5);
  assert.equal(m.clampSettings({ size: NaN }).size, 40);
  assert.deepEqual(m.clampSettings(undefined), m.clampSettings(m.DEFAULTS));
});

test('custom question is trimmed, capped, and handled locally', () => {
  const long = 'refund '.repeat(100);
  const s = m.clampSettings({ ...m.DEFAULTS, questionId: 'custom', customQuestion: long });
  assert.equal(s.customQuestion.length, 200);
  const r = m.run({ ...m.DEFAULTS, questionId: 'custom', customQuestion: '  card   refund bank <b>x</b> ' });
  assert.equal(r.question, 'card refund bank <b>x</b>');
  assert.equal(r.answer, null);
  assert.ok(r.rows.length > 0);
  assert.match(r.summary, /No answer key/);
  const empty = m.run({ ...m.DEFAULTS, questionId: 'custom', customQuestion: '' });
  assert.equal(empty.rows.length, 0);
  assert.match(empty.summary, /Type a question/);
});

test('every preset and question runs and stays within limits', () => {
  m.PRESETS.forEach((p) => {
    assert.deepEqual(m.clampSettings({ ...m.DEFAULTS, ...p.settings }), { ...m.clampSettings(m.DEFAULTS), ...p.settings });
    m.QUESTIONS.forEach((q) => {
      const r = m.run({ ...p.settings, questionId: q.id });
      assert.ok(r.used <= r.settings.budget);
      assert.ok(r.rows.length <= r.settings.topK);
      assert.ok(m.answerRange(q), q.id);
    });
  });
  assert.deepEqual(m.PRESETS[0].settings, {
    strategy: m.DEFAULTS.strategy, size: m.DEFAULTS.size, overlap: m.DEFAULTS.overlap,
    topK: m.DEFAULTS.topK, rerank: m.DEFAULTS.rerank, budget: m.DEFAULTS.budget
  });
});

test('approxTokens counts words', () => {
  assert.equal(m.approxTokens('a b  c\nd'), 4);
  assert.equal(m.approxTokens(''), 0);
});
