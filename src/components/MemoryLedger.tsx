import styles from '../css/memory-ledger.module.css';

type Part = 'weights' | 'slopes' | 'copy' | 'averages' | 'results';

const GPU = 141;
const SCALE = 150;
const LETTER: Record<Part, string> = {weights: 'A', slopes: 'B', copy: 'C', averages: 'D', results: 'E'};

/** Worked example from the lesson: 8 billion parameters, 2,048 tokens for each text. */
const ROWS: {name: string; total: string; parts: [Part, number][]}[] = [
  {name: 'Use the model', total: '16 GB', parts: [['weights', 16]]},
  {
    name: 'Train all of it, one text',
    total: '137 GB',
    parts: [
      ['weights', 16],
      ['slopes', 16],
      ['copy', 32],
      ['averages', 64],
      ['results', 9.1],
    ],
  },
  {
    name: 'Train an adapter, one text',
    total: '25 GB',
    parts: [
      ['weights', 16],
      ['results', 9.1],
    ],
  },
];

/** A static picture. The table below it in the lesson has every number and the meaning of the letters. */
export default function MemoryLedger() {
  return (
    <figure className={styles.ledger}>
      <figcaption>The same model on a GPU with 141 GB</figcaption>
      {ROWS.map(({name, total, parts}) => (
        <div key={name} className={styles.row}>
          <div className={styles.name}>
            {name}: <strong>{total}</strong>
          </div>
          <div className={styles.track} aria-hidden="true">
            {parts.map(([part, size]) => (
              <span key={part} className={styles[part]} style={{width: `${(size / SCALE) * 100}%`}}>
                {LETTER[part]}
              </span>
            ))}
            <span className={styles.limit} style={{left: `${(GPU / SCALE) * 100}%`}} />
          </div>
        </div>
      ))}
      <p className={styles.note}>The vertical line is the end of the memory.</p>
    </figure>
  );
}
