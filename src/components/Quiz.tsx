import {useId, useState, type ReactNode} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import styles from './Quiz.module.css';

interface Option {
  text: ReactNode;
  /** Shown after answering: why this option is right or wrong. */
  why: ReactNode;
  correct?: boolean;
}

/** One question with one right answer. Without JavaScript the answers sit in a normal disclosure. */
export default function Quiz({question, options}: {question: ReactNode; options: Option[]}) {
  const name = useId();
  const [chosen, setChosen] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const interactive = useIsBrowser();
  const answer = options.find((option) => option.correct)!;
  const picked = chosen === null ? undefined : options[chosen];

  if (!interactive) {
    return (
      <div className={styles.quiz}>
        <p className={styles.question}>{question}</p>
        <ul>
          {options.map((option, i) => (
            <li key={i}>{option.text}</li>
          ))}
        </ul>
        <details>
          <summary>Show the answer</summary>
          <p>
            <strong>{answer.text}</strong> {answer.why}
          </p>
        </details>
      </div>
    );
  }

  return (
    <form
      className={styles.quiz}
      onSubmit={(event) => {
        event.preventDefault();
        setChecked(true);
      }}>
      <fieldset>
        <legend className={styles.question}>{question}</legend>
        {options.map((option, i) => (
          <label key={i} className={styles.option}>
            <input
              type="radio"
              name={name}
              checked={chosen === i}
              onChange={() => {
                setChosen(i);
                setChecked(false);
              }}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      <button type="submit" className="atlas-button" disabled={chosen === null}>
        Check answer
      </button>
      <div role="status" className={styles.result}>
        {checked && picked && (
          <p data-correct={Boolean(picked.correct)}>
            <strong>{picked.correct ? 'Correct.' : 'Not quite.'}</strong> {picked.why}
          </p>
        )}
      </div>
    </form>
  );
}
