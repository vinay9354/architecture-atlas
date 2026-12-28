import {useId, useState, type ReactNode} from 'react';
import styles from './Controls.module.css';

/** Form parts shared by the visuals that let a reader change numbers. */

type Range = readonly [number, number];

export function Group({legend, note, children}: {legend: string; note?: string; children: ReactNode}) {
  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      {note && <p className={styles.hint}>{note}</p>}
      <div className={styles.fields}>{children}</div>
    </fieldset>
  );
}

interface FieldProps<T> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  hint?: string;
  disabled?: boolean;
}

/** Keeps what the reader is typing, and passes on only numbers inside the range. */
export function NumberField({
  label,
  value,
  range: [low, high],
  step = 1,
  onChange,
  hint,
  disabled,
}: FieldProps<number> & {range: Range; step?: number}) {
  const id = useId();
  const [typed, setTyped] = useState<string>();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={low}
        max={high}
        step={step}
        value={typed ?? value}
        disabled={disabled}
        aria-describedby={hint && `${id}-hint`}
        onChange={(event) => {
          setTyped(event.target.value);
          const next = parseFloat(event.target.value);
          if (Number.isFinite(next)) onChange(Math.min(high, Math.max(low, next)));
        }}
        onBlur={() => setTyped(undefined)}
      />
      {hint && (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      )}
    </div>
  );
}

export function Slider({
  label,
  value,
  range: [low, high],
  step = 1,
  text = String(value),
  onChange,
  hint,
  disabled,
}: FieldProps<number> & {range: Range; step?: number; text?: string}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        {label}: <strong>{text}</strong>
      </label>
      <input
        id={id}
        type="range"
        min={low}
        max={high}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={text}
        aria-describedby={hint && `${id}-hint`}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {hint && (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      )}
    </div>
  );
}

export function Choice<T extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
  wide,
}: FieldProps<T> & {options: readonly (readonly [T, string])[]; wide?: boolean}) {
  const id = useId();
  return (
    <div className={styles.field} data-wide={wide || undefined}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(options[event.target.selectedIndex]![0])}>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Check({label, value, onChange, hint}: FieldProps<boolean>) {
  return (
    <div className={styles.field}>
      <label className={styles.check}>
        <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
        {label}
      </label>
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  );
}

const same = (a: object, b: object): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Buttons that load a ready-made example. The one that matches the current settings is marked. */
export function Presets<T extends object>({
  presets,
  value,
  onPick,
}: {
  presets: readonly {id: string; label: string; description?: string; input: T}[];
  value: T;
  onPick: (input: T) => void;
}) {
  const current = presets.find((preset) => same(preset.input, value));
  return (
    <div className={styles.presets}>
      <div role="group" aria-label="Examples">
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="atlas-button"
            aria-pressed={preset === current}
            onClick={() => onPick(structuredClone(preset.input))}>
            {preset.label}
          </button>
        ))}
      </div>
      <p className={styles.hint}>
        {current ? current.description : 'You changed the numbers. Pick an example to go back.'}
      </p>
    </div>
  );
}

/** The one-sentence result. Screen readers announce it when it changes. */
export function Summary({children}: {children: ReactNode}) {
  return (
    <p className={styles.summary} role="status">
      {children}
    </p>
  );
}

/** Two columns of names and values. */
export function Facts({caption, rows}: {caption: string; rows: readonly (readonly [string, ReactNode])[]}) {
  return (
    <table className={styles.facts}>
      <caption>{caption}</caption>
      <tbody>
        {rows.map(([name, value]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
