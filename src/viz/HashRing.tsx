import {useState} from 'react';
import {
  addServer,
  compare,
  KEYS,
  MIN_SERVERS,
  NAMES,
  num,
  pct,
  POINTS,
  removeServer,
  SPACE,
  START,
  summarize,
  type Input,
  type Result,
} from './models/hash-ring';
import {Choice, Facts, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './HashRing.module.css';

const MIDDLE = 160;
const RADIUS = 108;

export default function HashRing() {
  const [input, setInput] = useState<Input>(START);
  const result = compare(input);
  const count = input.after.length;
  return (
    <VisualFrame
      title="Add or remove a server"
      objective="Predict how many keys move when the number of servers changes, and how even the load is."
      simplified={`${num(KEYS)} keys, all equally busy, one copy of each, and servers of the same size.`}>
      <div className={styles.controls}>
        <button
          type="button"
          className="atlas-button"
          data-primary
          disabled={count === NAMES.length}
          onClick={() => setInput(addServer(input))}>
          Add a server
        </button>
        <button type="button" className="atlas-button" onClick={() => setInput({...START, points: input.points})}>
          Start again
        </button>
      </div>
      <Choice
        label="Points on the ring for each server"
        value={input.points}
        options={POINTS.map((points) => [points as number, num(points)] as const)}
        onChange={(points) => setInput({...input, points})}
      />
      <div className={styles.result}>
        <Summary>{summarize(result)}</Summary>
      </div>

      <div className={styles.stage}>
        <Ring result={result} points={input.points} />
        <div>
          <p className={styles.title}>Keys on each server. The dashed line is an equal share.</p>
          <ul className={styles.load}>
            {result.load.map(({server, keys}) => (
              <li key={server}>
                <strong>{server}</strong>
                <span className={styles.track} aria-hidden="true">
                  <span className={styles.bar} style={{width: `${(keys / result.busiest) * 100}%`}} />
                  <span className={styles.fair} style={{left: `${(result.fairShare / result.busiest) * 100}%`}} />
                </span>
                <span className={styles.count}>{num(keys)}</span>
                <button
                  type="button"
                  className="atlas-button"
                  disabled={count <= MIN_SERVERS}
                  aria-label={`Remove server ${server}`}
                  onClick={() => setInput(removeServer(input, server))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Facts
        caption="The last change, for the same servers and keys"
        rows={[
          ['Keys moved on the ring', `${num(result.moved)} (${pct(result.moved)})`],
          ['Keys moved with hash modulo N', `${num(result.movedModulo)} (${pct(result.movedModulo)})`],
          ['An equal share for one server', `${num(result.needed)} (${pct(result.needed)})`],
          ['Busiest server on the ring now', `${(result.busiest / result.fairShare).toFixed(2)} times an equal share`],
          [
            'Quietest server on the ring now',
            `${(result.quietest / result.fairShare).toFixed(2)} times an equal share`,
          ],
        ]}
      />
    </VisualFrame>
  );
}

/** Position 0 is at the top, and positions grow clockwise. */
const place = (at: number, radius: number): {x: number; y: number} => {
  const angle = (at / SPACE) * 2 * Math.PI;
  return {x: MIDDLE + radius * Math.sin(angle), y: MIDDLE - radius * Math.cos(angle)};
};

function arc([from, to]: [number, number]): string {
  const a = place(from, RADIUS);
  const b = place(to, RADIUS);
  const long = (to - from + SPACE) % SPACE > SPACE / 2 ? 1 : 0;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}A${RADIUS} ${RADIUS} 0 ${long} 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

function Ring({result: {ring, arcs, joined, left}, points}: {result: Result; points: number}) {
  const total = num(ring.length);
  const spoken =
    points === 1
      ? `A hash ring. Clockwise from the top: ${ring.map((point) => `server ${point.server}`).join(', ')}.`
      : `A hash ring with ${total} points.`;
  return (
    <div className={styles.ring}>
      <svg viewBox="0 0 320 320" role="img" aria-label={spoken}>
        <circle className={styles.circle} cx={MIDDLE} cy={MIDDLE} r={RADIUS} />
        <path className={styles.moved} d={arcs.map(arc).join('')} />
        {points <= 10 &&
          ring.map((point) => {
            const dot = place(point.at, RADIUS);
            return <circle key={point.at} className={styles.point} cx={dot.x} cy={dot.y} r={points === 1 ? 7 : 3.5} />;
          })}
        {points === 1 &&
          ring.map((point) => {
            const label = place(point.at, RADIUS + 27);
            return (
              <text key={point.at} className={styles.name} x={label.x} y={label.y + 6}>
                {point.server}
              </text>
            );
          })}
        <text className={styles.note} x={MIDDLE} y={MIDDLE - 4}>
          {total} points
        </text>
        <text className={styles.note} x={MIDDLE} y={MIDDLE + 18}>
          read clockwise
        </text>
      </svg>
      <p className={styles.title}>
        {joined && `Thick: the parts that server ${joined} took over.`}
        {left && `Thick: the parts that server ${left} gave up.`}
        {!joined && !left && 'Each key belongs to the next point clockwise.'}
      </p>
    </div>
  );
}
