import {useState} from 'react';
import {
  answers,
  COPIES,
  heal,
  MODE_NAMES,
  NEW,
  read,
  settle,
  SIDES,
  split,
  start,
  summarize,
  write,
  type Mode,
  type Outcome,
  type Side,
  type State,
} from './models/partition-choice';
import {Choice, Facts, Summary} from './players/Controls';
import VisualFrame from './players/VisualFrame';
import styles from './PartitionChoice.module.css';

const MODES: Mode[] = ['refuse', 'answer'];
const OUTCOMES: Record<Outcome, string> = {ok: 'Fine', stale: 'Problem', error: 'Error'};

export default function PartitionChoice() {
  const [state, setState] = useState<State>(start);
  return (
    <VisualFrame
      title="Refuse or answer?"
      objective="See what each choice costs while the network is split, and after it heals."
      simplified="One value, one clean split, and no crashes. A side knows at once that it is cut off, which real servers can only guess.">
      <div className={styles.choice}>
        <Choice
          label="What does a side do when it is cut off?"
          value={state.mode}
          options={MODES.map((mode) => [mode, MODE_NAMES[mode]] as const)}
          onChange={(mode) => setState(start(mode))}
        />
      </div>
      <Summary>{summarize(state)}</Summary>

      <div className={styles.network}>
        <SidePanel side="left" state={state} onChange={setState} />
        <p className={styles.link} data-cut={state.split || undefined}>
          {state.split ? 'cut' : 'linked'}
        </p>
        <SidePanel side="right" state={state} onChange={setState} />
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className="atlas-button"
          data-primary
          disabled={state.conflict}
          onClick={() => setState(state.split ? heal(state) : split(state))}>
          {state.split ? 'Heal the network' : 'Split the network'}
        </button>
        <button type="button" className="atlas-button" onClick={() => setState(start(state.mode))}>
          Start again
        </button>
      </div>
      {state.conflict && (
        <div className={styles.conflict} role="group" aria-label="Settle the conflict">
          <p>Both writes were confirmed to a client. Which one stays?</p>
          <div className={styles.controls}>
            {SIDES.map((side) => (
              <button key={side} type="button" className="atlas-button" onClick={() => setState(settle(state, side))}>
                Keep {state.value[side]} ({side})
              </button>
            ))}
          </div>
        </div>
      )}

      <p className={styles.title}>What happened, newest first</p>
      <ol className={styles.events}>
        {state.events.length === 0 && <li>Nothing yet. Read or write on either side, then split the network.</li>}
        {state.events.map((event) => (
          <li key={event.id} data-outcome={event.outcome}>
            <strong>{OUTCOMES[event.outcome]}.</strong> {event.text}
          </li>
        ))}
      </ol>
      <Facts
        caption="Count since the start"
        rows={[
          ['Writes confirmed', state.saved],
          ['Requests refused', state.errors],
          ['Reads that missed a confirmed write', state.stale],
          ['Confirmed writes lost', state.lost],
        ]}
      />
    </VisualFrame>
  );
}

function SidePanel({side, state, onChange}: {side: Side; state: State; onChange: (state: State) => void}) {
  const up = answers(state, side);
  const label = side === 'left' ? 'Left side' : 'Right side';
  return (
    <div className={styles.side} role="group" aria-label={label} data-up={up}>
      <p className={styles.name}>{label}</p>
      <p>
        {COPIES[side]} of 3 copies, {up ? 'answers' : 'refuses'}
      </p>
      <p className={styles.value}>
        Shop closes at <strong>{state.value[side]}</strong>
      </p>
      <button
        type="button"
        className="atlas-button"
        aria-label={`Read on the ${side} side`}
        disabled={state.conflict}
        onClick={() => onChange(read(state, side))}>
        Read
      </button>
      <button
        type="button"
        className="atlas-button"
        aria-label={`Write ${NEW[side]} on the ${side} side`}
        disabled={state.conflict}
        onClick={() => onChange(write(state, side))}>
        Write {NEW[side]}
      </button>
    </div>
  );
}
