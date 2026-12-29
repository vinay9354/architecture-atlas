import {useEffect, useId, useState} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {between, ServerNode} from '../theme/ServerNode';
import {nodesAt, type FlowScenario} from '../scenarios/types';
import VisualFrame from './VisualFrame';
import styles from './FlowPlayer.module.css';

/** Time to read a step while playing: about 200 words a minute, plus the movement. */
const readingTime = (text: string): number => 2000 + text.split(/\s+/).length * 300;

/** On the line, or beside it when the line is upright: on the side that has more room. */
const labelPlace = (a: {x: number; y: number}, b: {x: number; y: number}, width: number, label: string) => {
  const x = (a.x + b.x) / 2;
  const y = (a.y + b.y) / 2 + 4;
  // On a short level line the label would hide the arrow, so it goes above.
  const hides = Math.abs(a.y - b.y) < 10 && Math.abs(a.x - b.x) < label.length * 6 + 30;
  if (hides) return {x, y: y - 12, textAnchor: 'middle' as const};
  if (Math.abs(a.x - b.x) >= 20) return {x, y, textAnchor: 'middle' as const};
  return x > width * 0.75 ? {x: x - 12, y, textAnchor: 'end' as const} : {x: x + 12, y, textAnchor: 'start' as const};
};

export default function FlowPlayer({scenario}: {scenario: FlowScenario}) {
  const id = useId();
  const interactive = useIsBrowser();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const {steps, width, height} = scenario;
  const step = steps[index]!;
  const last = steps.length - 1;
  const nodes = nodesAt(scenario, index);
  const node = (name: string) => nodes.find((n) => n.id === name)!;

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === last) setPlaying(false);
    }, readingTime(step.text));
    return () => clearTimeout(timer);
  }, [playing, index, last, step.text]);

  const go = (next: number): void => {
    setPlaying(false);
    setIndex(next);
  };

  return (
    <VisualFrame title={scenario.title} objective={scenario.objective} simplified={scenario.simplified}>
      <div className={styles.stage}>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Step ${index + 1}: ${step.title}`}>
          <defs>
            <marker
              id={`${id}-arrow`}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="8"
              markerHeight="8"
              orient="auto">
              <path d="M0 0 8 4 0 8z" className={styles.arrow} />
            </marker>
          </defs>
          {step.messages?.map((message) => {
            const a = between(node(message.from), node(message.to), 0);
            const b = between(node(message.from), node(message.to), 1);
            return (
              <g key={`${index}-${message.from}-${message.to}`}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={styles.link} markerEnd={`url(#${id}-arrow)`} />
                <circle
                  className={styles.packet}
                  cx={a.x}
                  cy={a.y}
                  r={6}
                  style={{'--dx': `${b.x - a.x}px`, '--dy': `${b.y - a.y}px`} as React.CSSProperties}
                />
                <text {...labelPlace(a, b, width, message.label)} className={styles.label}>
                  {message.label}
                </text>
              </g>
            );
          })}
          {nodes.map((n) => (
            <g key={n.id}>
              <ServerNode x={n.x} y={n.y} name={n.name} look={n.look ?? 'follower'} detail={n.detail} />
              {n.log?.map((entry, i) => (
                <g key={i} transform={`translate(${n.x + (n.y < 200 ? 64 : 0)} ${n.y + (n.y < 200 ? 0 : 54)})`}>
                  <rect
                    x={-22}
                    y={-13}
                    width={44}
                    height={26}
                    rx={4}
                    className={entry.committed ? styles.committed : styles.pending}
                  />
                  <text y={5} className={styles.entry}>
                    {entry.text}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </svg>

        <div>
          {interactive && (
            <div className={styles.controls}>
              <button type="button" className="atlas-button" disabled={index === 0} onClick={() => go(index - 1)}>
                Back
              </button>
              <button
                type="button"
                className="atlas-button"
                data-primary
                disabled={index === last}
                onClick={() => go(index + 1)}>
                Next
              </button>
              <button
                type="button"
                className="atlas-button"
                onClick={() => {
                  if (!playing && index === last) setIndex(0);
                  setPlaying(!playing);
                }}>
                {playing ? 'Pause' : index === last ? 'Play again' : 'Play'}
              </button>
            </div>
          )}
          {/* Every step takes the same space, so the page does not jump. */}
          <div className={styles.texts} aria-live={playing ? 'off' : 'polite'} data-pagefind-ignore>
            {steps.map((s, i) => (
              <div key={s.title} className={i === index ? undefined : styles.inactive} aria-hidden={i !== index}>
                <p className={styles.count}>
                  Step {i + 1} of {steps.length}
                </p>
                <p className={styles.stepTitle}>{s.title}</p>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <details className={styles.text}>
        <summary>Read all {steps.length} steps as text</summary>
        <ol>
          {steps.map((s) => (
            <li key={s.title}>
              <strong>{s.title}.</strong> {s.text}
            </li>
          ))}
        </ol>
      </details>
    </VisualFrame>
  );
}
