import {useId, useState} from 'react';
import {
  add,
  ask,
  bestHashes,
  clean,
  DEFAULTS,
  expectedRate,
  explain,
  fill,
  LIMITS,
  MAX_WORDS,
  mistakes,
  PRESETS,
  TRIES,
  type Input,
} from './models/bloom-filter';
import {Facts, Group, Presets, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './BloomFilter.module.css';

const pct = (share: number): string => `${(share * 100).toFixed(1)}%`;

export default function BloomFilter() {
  const id = useId();
  const [input, setInput] = useState<Input>(() => structuredClone(DEFAULTS));
  const [typed, setTyped] = useState('david');
  const [asked, setAsked] = useState<string>();
  const array = fill(input);
  const answer = asked ? ask(input, asked) : undefined;
  const ready = clean(typed) !== '';
  const ones = array.filter(Boolean).length;
  const full = input.words.length >= MAX_WORDS;
  return (
    <VisualFrame
      title="Which names has the filter seen?"
      objective="See why a Bloom filter never misses a name that was added, but sometimes reports one that was not."
      simplified="A tiny filter with at most 96 bits. Real ones have millions. The simulator also remembers the names, so that it can tell you when the filter is wrong. A real filter cannot know.">
      <Presets
        presets={PRESETS}
        value={input}
        onPick={(next) => {
          setInput(next);
          setAsked(undefined);
        }}
      />

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) setAsked(typed);
        }}>
        <label htmlFor={id}>Name</label>
        <input
          id={id}
          type="text"
          maxLength={16}
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <button type="submit" className="atlas-button" data-primary disabled={!ready}>
          Test it
        </button>
        <button
          type="button"
          className="atlas-button"
          disabled={!ready || full}
          onClick={() => {
            setInput(add(input, typed));
            setAsked(typed);
          }}>
          Add it
        </button>
      </form>

      <Summary>{answer ? explain(answer) : 'Type a name, then test it or add it.'}</Summary>
      {answer && (
        <p>
          {input.hashes === 1 ? 'The hash function picks bit' : `The ${input.hashes} hash functions pick the bits`}{' '}
          {answer.positions.join(', ')} for “{answer.word}”. They have a thick border below.
        </p>
      )}

      <ol className={styles.bits} aria-label={`${input.bits} bits, ${ones} of them are 1`}>
        {array.map((on, position) => (
          <li key={position} data-on={on || undefined} data-picked={answer?.positions.includes(position) || undefined}>
            <span className={styles.position}>{position}</span>
            <strong>{on ? 1 : 0}</strong>
          </li>
        ))}
      </ol>
      <p>
        <strong>Added so far:</strong> {input.words.join(', ') || 'nothing'}.
      </p>

      <Group legend="Size of the filter" note="A change builds the filter again from the names.">
        <Slider
          label="Bits"
          value={input.bits}
          range={LIMITS.bits}
          step={8}
          onChange={(bits) => setInput({...input, bits})}
        />
        <Slider
          label="Hash functions"
          value={input.hashes}
          range={LIMITS.hashes}
          hint="Each one picks one bit for a name."
          onChange={(hashes) => setInput({...input, hashes})}
        />
      </Group>
      <Facts
        caption="How often is it wrong?"
        rows={[
          ['Bits that are 1', `${ones} of ${input.bits}`],
          [
            'Expected false positives, from the formula',
            pct(expectedRate(input.bits, input.hashes, input.words.length)),
          ],
          [
            `Counted here, with ${TRIES.toLocaleString('en')} names that were never added`,
            `${mistakes(input).toLocaleString('en')}, or ${pct(mistakes(input) / TRIES)}`,
          ],
          ['Best number of hash functions for this size', bestHashes(input.bits, input.words.length)],
        ]}
      />
    </VisualFrame>
  );
}
