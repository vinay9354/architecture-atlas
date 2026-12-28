import {useId, useState} from 'react';
import Table from '@site/src/components/Table';
import {
  answerWordsIn,
  approxTokens,
  clampSettings,
  CORPUS,
  DEFAULTS,
  LIMITS,
  parsedDoc,
  PRESETS,
  QUESTIONS,
  RERANK_CANDIDATES,
  run,
  type ParsedDoc,
  type Result,
  type Row,
  type Settings,
} from './models/rag';
import {Check, Choice, Group, NumberField, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './RagExplorer.module.css';

const questions = [
  ...QUESTIONS.map(({id, text}) => [id, text] as const),
  ['custom', 'Your own question (type it below)'] as const,
];

export default function RagExplorer() {
  const [settings, setSettings] = useState<Settings>(() => ({...DEFAULTS}));
  const typing = useId();
  const result = run(settings);
  const change = (part: Partial<Settings>): void => setSettings({...settings, ...part});
  const presets = PRESETS.map((preset) => ({...preset, input: {...settings, ...preset.settings}}));
  const fixed = settings.strategy === 'fixed';

  return (
    <VisualFrame
      title="RAG pipeline explorer"
      objective="Predict which text reaches the model when you change how documents are cut and searched."
      simplified="Six short invented documents, one word counts as one token, keyword scoring (BM25) stands in for embedding search, and no model is called.">
      <Group legend="Question">
        <Choice
          wide
          label="Ask the documents"
          value={settings.questionId}
          options={questions}
          onChange={(questionId) => change({questionId})}
        />
        {settings.questionId === 'custom' && (
          <div className={styles.own}>
            <label htmlFor={typing}>Your question (it stays in this page)</label>
            <input
              id={typing}
              type="text"
              autoComplete="off"
              maxLength={LIMITS.customQuestionMax}
              value={settings.customQuestion}
              onChange={(event) => change({customQuestion: event.target.value})}
            />
          </div>
        )}
      </Group>
      <Presets presets={presets} value={settings} onPick={setSettings} />
      <Summary>{result.summary}</Summary>
      <Cuts result={result} />
      <Budget result={result} />

      <Group legend="Cutting the documents">
        <Choice
          label="Where to cut"
          value={settings.strategy}
          options={[
            ['fixed', 'After a fixed number of words'],
            ['sentence', 'Between sentences, never across a heading'],
          ]}
          onChange={(strategy) => change({strategy})}
        />
        <Slider
          label="Chunk size"
          value={settings.size}
          range={LIMITS.size}
          text={`${settings.size} words`}
          onChange={(size) =>
            setSettings({...clampSettings({...settings, size}), customQuestion: settings.customQuestion})
          }
        />
        <Slider
          label="Overlap"
          value={settings.overlap}
          range={[0, Math.floor(settings.size * LIMITS.overlapMaxRatio)]}
          text={fixed ? `${settings.overlap} words` : 'not used'}
          disabled={!fixed}
          onChange={(overlap) => change({overlap})}
        />
      </Group>
      <Group legend="Choosing what the model sees">
        <Slider
          label="Chunks to keep (top K)"
          value={settings.topK}
          range={LIMITS.topK}
          onChange={(topK) => change({topK})}
        />
        <NumberField
          label="Room for sources (tokens)"
          value={settings.budget}
          range={LIMITS.budget}
          onChange={(n) => change({budget: Math.round(n)})}
        />
        <Check
          label={`Rerank the best ${RERANK_CANDIDATES} first`}
          value={settings.rerank}
          hint="A simple rule stands in for a real reranking model."
          onChange={(rerank) => change({rerank})}
        />
      </Group>

      <Ranking result={result} />
      <Sources result={result} />
      <details>
        <summary>Show the prompt that would be sent (about {approxTokens(result.prompt)} words)</summary>
        <pre className={styles.prompt} tabIndex={0}>
          {result.prompt}
        </pre>
      </details>
      <details>
        <summary>Show the six invented documents</summary>
        {CORPUS.map((doc) => (
          <div key={doc.id}>
            <p>
              <strong>{doc.title}</strong> (<code>{doc.id}</code>)
            </p>
            {doc.sections.map((section) => (
              <p key={section.heading}>
                <em>{section.heading}.</em> {section.sentences.join(' ')}
              </p>
            ))}
          </div>
        ))}
      </details>
    </VisualFrame>
  );
}

/** One line per chunk of the document that holds the answer, drawn at the place it was cut from. */
function Cuts({result}: {result: Result}) {
  const {answer, chunks, rows} = result;
  const doc = parsedDoc(answer?.doc ?? rows[0]?.doc ?? CORPUS[0]!.id)!;
  const own = chunks.filter((chunk) => chunk.doc === doc.id);
  const percent = (words: number): string => `${(words / doc.words.length) * 100}%`;
  const band = answer && {left: percent(answer.start), width: percent(answer.words)};
  return (
    <div className={styles.cuts}>
      <p>
        <strong>Where “{doc.title}” is cut</strong> ({doc.words.length} words)
      </p>
      <ul>
        {own.map((chunk) => {
          const row = rows.find(({id}) => id === chunk.id);
          const words = answer ? answerWordsIn(chunk, answer) : 0;
          const fate = !row ? 'not found' : row.included ? `source S${row.rank}` : 'no room';
          return (
            <li key={chunk.id}>
              <span>
                Chunk {chunk.index}: {fate}
                {answer && words > 0 && `, ${words} of ${answer.words} answer words`}
              </span>
              <span className={styles.track} aria-hidden="true">
                {band && <span className={styles.band} style={band} />}
                <span
                  className={styles.chunk}
                  data-fate={!row ? 'missed' : row.included ? 'in' : 'dropped'}
                  style={{left: percent(chunk.start), width: percent(chunk.words)}}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <p className={styles.key}>
        Filled: the model gets this chunk. Outlined: found, but there was no room. Dashed: not found.
        {answer && ' Shaded: the sentence with the answer. '}
        {answer &&
          (answer.intactInIndex
            ? 'At least one chunk holds that whole sentence.'
            : 'Every cut splits that sentence, so no chunk holds all of it.')}
      </p>
    </div>
  );
}

function Budget({result: {rows, used, budget}}: {result: Result}) {
  const total = Math.max(
    budget,
    rows.reduce((sum, row) => sum + row.tokens, 0),
  );
  const percent = (tokens: number): string => `${(tokens / total) * 100}%`;
  return (
    <div className={styles.budget}>
      <p>
        <strong>Room for sources:</strong> {used} of {budget} tokens used
      </p>
      <div className={styles.meter} aria-hidden="true">
        {rows.map((row) => (
          <span
            key={row.id}
            data-in={row.included || undefined}
            title={`${row.id}: ${row.tokens} tokens`}
            style={{width: percent(row.tokens)}}>
            {row.included && <span>S{row.rank}</span>}
          </span>
        ))}
        <span className={styles.limit} style={{left: percent(budget)}} />
      </div>
    </div>
  );
}

function Ranking({result: {rows, answer, settings}}: {result: Result}) {
  if (rows.length === 0) return null;
  return (
    <Table>
      <caption>
        The best {settings.topK} chunks
        {settings.rerank ? `, after reranking the best ${RERANK_CANDIDATES} by BM25` : ', by BM25 score'}
      </caption>
      <thead>
        <tr>
          {['Rank', 'Chunk', 'BM25 (rank)', 'Rerank', 'Tokens', 'Reaches the model?', 'Answer words'].map((name) => (
            <th key={name} scope="col">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>{row.rank}</td>
            <th scope="row">{row.id}</th>
            <td>
              {row.bm25.toFixed(2)} ({row.bm25Rank})
            </td>
            <td>{row.rerank === null ? 'n/a' : row.rerank.toFixed(2)}</td>
            <td>{row.tokens}</td>
            <td>{row.included ? `yes, as S${row.rank}` : 'no room'}</td>
            <td>{answer ? `${row.answerWords} of ${answer.words}` : 'n/a'}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function Sources({result: {rows, answer}}: {result: Result}) {
  return (
    <div className={styles.sources}>
      <p>
        <strong>What the model gets</strong>
        {answer && ' (the answer is highlighted)'}
      </p>
      {!rows.some((row) => row.included) && <p>Nothing. The prompt says that no source was found.</p>}
      <ul>
        {rows
          .filter((row) => row.included)
          .map((row) => (
            <li key={row.id}>
              <strong>
                S{row.rank} {row.id}
              </strong>{' '}
              <SourceText row={row} answer={answer} />
            </li>
          ))}
      </ul>
    </div>
  );
}

/** True when a cut before word `at` falls inside a sentence. */
const splits = ({words}: ParsedDoc, at: number): boolean =>
  at > 0 && at < words.length && words[at]!.sentence !== -1 && words[at]!.sentence === words[at - 1]!.sentence;

function SourceText({row: {chunk}, answer}: {row: Row; answer: Result['answer']}) {
  const doc = parsedDoc(chunk.doc)!;
  const words = (from: number, to: number): string =>
    doc.words
      .slice(from, to)
      .map((word) => word.text)
      .join(' ');
  const here = answer?.doc === chunk.doc ? answer : {start: chunk.end, end: chunk.end};
  const start = Math.min(chunk.end, Math.max(chunk.start, here.start));
  const end = Math.max(start, Math.min(chunk.end, here.end));
  return (
    <>
      {splits(doc, chunk.start) && <span className={styles.cut}>[starts in the middle of a sentence] </span>}
      {words(chunk.start, start)} {end > start && <mark>{words(start, end)}</mark>} {words(end, chunk.end)}
      {splits(doc, chunk.end) && <span className={styles.cut}> [stops in the middle of a sentence]</span>}
    </>
  );
}
