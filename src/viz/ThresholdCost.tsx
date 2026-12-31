import {useState} from 'react';
import {classifyParcels, cutoffs, type Cutoff, type FalseAlarmCost} from './models/threshold-cost';
import {Choice, Group, Slider, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './ThresholdCost.module.css';

export default function ThresholdCost() {
  const [cutoff, setCutoff] = useState<Cutoff>(50);
  const [price, setPrice] = useState<FalseAlarmCost>(1);
  const result = classifyParcels(cutoff, price);
  const choices = cutoffs.map((value) => classifyParcels(value, price));
  const least = Math.min(...choices.map((r) => r.total));
  return (
    <VisualFrame
      title="The price of a parcel warning"
      objective="Choose the least costly threshold for the action a warning triggers."
      simplified="The same 1,000 invented parcels have known outcomes. Each miss costs €10. Only the cost of a false alarm changes; the model does not learn again.">
      <Group legend="Choose a decision rule">
        <Slider
          label="Warning threshold"
          range={[30, 70]}
          step={20}
          value={cutoff}
          text={(cutoff / 100).toFixed(1)}
          onChange={(n) => {
            const valid = cutoffs.find((v) => v === n);
            if (valid !== undefined) setCutoff(valid);
          }}
        />
        <Choice<FalseAlarmCost>
          label="What a warning triggers"
          value={price}
          options={[
            [1, 'Message (€1 per false alarm)'],
            [5, 'Staff call (€5 per false alarm)'],
          ]}
          onChange={setPrice}
        />
      </Group>
      <table className={styles.matrix}>
        <caption>Parcels at threshold {(cutoff / 100).toFixed(1)}</caption>
        <thead>
          <tr>
            <th scope="col">Actual outcome</th>
            <th scope="col">Warn</th>
            <th scope="col">Do not warn</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Late</th>
            <td>{result.caught}</td>
            <td>{result.missed}</td>
          </tr>
          <tr>
            <th scope="row">On time</th>
            <td>{result.falseAlarms}</td>
            <td>{result.quietOnTime}</td>
          </tr>
        </tbody>
      </table>
      <Summary>
        {result.warnings} warnings. {result.missed} misses × €10 + {result.falseAlarms} false alarms × €{price} = €
        {result.total}.
      </Summary>
      <p>
        <strong>Total cost for the same parcels</strong>
      </p>
      <ul className={styles.comparison}>
        {choices.map((r) => (
          <li key={r.cutoff}>
            <span>
              {(r.cutoff / 100).toFixed(1)}: €{r.total}
              {r.total === least ? ' (lowest cost)' : ''}
              {r.cutoff === cutoff ? ' (selected)' : ''}
            </span>
            <div aria-hidden="true" className={styles.track}>
              <div className={styles.bar} style={{width: `${(100 * r.total) / 900}%`}} />
            </div>
          </li>
        ))}
      </ul>
    </VisualFrame>
  );
}
