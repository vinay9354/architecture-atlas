import {useId, type ReactNode} from 'react';
import styles from './VisualFrame.module.css';

interface Props {
  title: string;
  objective: string;
  simplified: string;
  children: ReactNode;
}

/** Every visual says what it teaches and what it leaves out. */
export default function VisualFrame({title, objective, simplified, children}: Props) {
  const id = useId();
  return (
    <figure className={styles.frame} aria-labelledby={id}>
      <figcaption>
        <p id={id} className={styles.title}>
          {title}
        </p>
        <p>
          <strong>Goal:</strong> {objective}
        </p>
      </figcaption>
      {children}
      <p className={styles.simplified}>
        <strong>Simplified:</strong> {simplified}
      </p>
    </figure>
  );
}
