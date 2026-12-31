import {useId, useState} from 'react';
import {
  classifyParcels,
  cutoffs,
  getsWarning,
  scoreBands,
  type Cutoff,
  type FalseAlarmCost,
} from './models/threshold-cost';
import {Choice, Group, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './ThresholdCost.module.css';

const scoreLabel = (score: number) => (score / 100).toFixed(1);
const parcelsPerMark = 10;

function ScorePlot({cutoff}: {cutoff: Cutoff}) {
  // The dots never move. The boundary sits at the start of the first column that gets warned.
  const left = 12,
    column = 64,
    right = left + column * scoreBands.length;
  const boundary = left + column * scoreBands.findIndex(({score}) => getsWarning(score, cutoff));
  return (
    <svg
      className={styles.plot}
      viewBox="0 0 280 217"
      role="img"
      aria-label={`Parcels grouped by score. The warning line starts at ${scoreLabel(cutoff)}. Scores at or above it get a warning. Triangles are late, open circles are on time. Each mark stands for ten parcels.`}>
      <rect x={boundary} y={25} width={right - boundary} height={148} className={styles.warnZone} />
      <text x={(left + boundary) / 2} y={18}>
        Quiet
      </text>
      <text x={(boundary + right) / 2} y={18}>
        Warn
      </text>
      {scoreBands.map(({score, late, onTime}, index) => {
        const start = left + index * column;
        return (
          <g key={score}>
            {Array.from({length: (late + onTime) / parcelsPerMark}, (_, i) => {
              const x = start + 9 + (i % 6) * 9;
              const y = 165 - Math.floor(i / 6) * 10.5;
              return i < late / parcelsPerMark ? (
                <path key={i} className={styles.late} d={`M${x},${y - 4} l4,7 h-8 z`} />
              ) : (
                <circle key={i} className={styles.onTime} cx={x} cy={y} r={3} />
              );
            })}
            <text x={start + column / 2} y={192}>
              {scoreLabel(score)}
            </text>
          </g>
        );
      })}
      <line className={styles.axis} x1={left} x2={right} y1={173} y2={173} />
      <line className={styles.boundary} x1={boundary} x2={boundary} y1={23} y2={177} />
      <text x={140} y={214}>
        Parcel score
      </text>
    </svg>
  );
}

export default function ThresholdCost() {
  const [cutoff, setCutoff] = useState<Cutoff>(50);
  const [price, setPrice] = useState<FalseAlarmCost>(1);
  const [showCosts, setShowCosts] = useState(false);
  const comparisonId = useId();
  const result = classifyParcels(cutoff, price);
  const choices = cutoffs.map((value) => classifyParcels(value, price));
  const least = Math.min(...choices.map((r) => r.total));
  return (
    <VisualFrame
      title="The price of a parcel warning"
      objective="Move the warning line, then choose the threshold that costs least for this action."
      simplified="These are 1,000 invented parcels with four possible scores and known outcomes. A miss costs €10. Changing the action changes the price of a false alarm, not the parcels or their scores.">
      <Group legend="Try a decision rule">
        <Choice<FalseAlarmCost>
          label="What a warning triggers"
          value={price}
          options={[
            [1, 'Message (€1 per false alarm)'],
            [5, 'Staff call (€5 per false alarm)'],
          ]}
          onChange={(next) => {
            setPrice(next);
            setShowCosts(false);
          }}
        />
        <Slider
          label="Warning threshold"
          range={[30, 70]}
          step={20}
          value={cutoff}
          text={scoreLabel(cutoff)}
          onChange={(n) => {
            const next = cutoffs.find((v) => v === n);
            if (next !== undefined) {
              setCutoff(next);
              setShowCosts(false);
            }
          }}
        />
      </Group>
      <p className={styles.key}>
        Each mark is ten parcels. <strong>Solid triangles</strong> arrived late; <strong>open circles</strong> arrived
        on time. The line moves. Every score group on its right gets warned, including the group at the threshold.
      </p>
      <ScorePlot cutoff={cutoff} />
      <Summary>
        {result.warnings} warnings: {result.caught} caught and {result.falseAlarms} false alarms. On the quiet side:{' '}
        {result.missed} missed and {result.quietOnTime} correctly left alone.
      </Summary>
      <p>Which threshold would you use for this action? Set the line there, then check your choice.</p>
      <button
        type="button"
        className="atlas-button"
        aria-expanded={showCosts}
        aria-controls={comparisonId}
        onClick={() => setShowCosts(!showCosts)}>
        {showCosts ? 'Hide cost comparison' : `Choose ${scoreLabel(cutoff)} and compare costs`}
      </button>
      <div id={comparisonId} hidden={!showCosts}>
        {showCosts && (
          <>
            <p className={styles.equation}>
              Your choice: {result.missed} misses × €10 + {result.falseAlarms} false alarms × €{price} ={' '}
              <strong>€{result.total}</strong>.
            </p>
            <ul aria-label="Cost by threshold">
              {choices.map((r) => (
                <li key={r.cutoff}>
                  {scoreLabel(r.cutoff)}: €{r.total}
                  {r.total === least ? ' (lowest cost)' : ''}
                  {r.cutoff === cutoff ? ' (selected)' : ''}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </VisualFrame>
  );
}
