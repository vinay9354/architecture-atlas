import styles from '../css/experiment-records.module.css';

/** Assignment is the base population; exposure never gates the outcome join. */
export default function ExperimentRecords() {
  return (
    <figure className={styles.records}>
      <figcaption>Keep the assignment list; use exposure only as a side check.</figcaption>
      <svg
        viewBox="0 0 276 208"
        role="img"
        aria-label="All assignments and the order feed go directly into a join by shopper. Exposure is a separate diagnostic branch, not a filter on that join.">
        <defs>
          <marker
            id="experiment-join-arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="5"
            markerHeight="5"
            orient="auto">
            <path d="M0 0 L8 4 L0 8 Z" />
          </marker>
        </defs>
        <g className={styles.nodes}>
          <rect x="3" y="8" width="125" height="48" rx="4" />
          <rect x="161" y="8" width="112" height="48" rx="4" />
          <rect x="3" y="90" width="125" height="45" rx="4" />
          <rect x="161" y="90" width="112" height="45" rx="4" />
          <rect x="3" y="165" width="270" height="38" rx="4" />
        </g>
        <g className={styles.arrows} markerEnd="url(#experiment-join-arrow)">
          <line x1="65" y1="56" x2="65" y2="89" />
          <line x1="161" y1="112" x2="129" y2="112" />
          <line x1="65" y1="135" x2="65" y2="164" />
          <line x1="128" y1="32" x2="160" y2="32" strokeDasharray="4 3" />
        </g>
        <text x="65" y="28">
          Assigned
        </text>
        <text x="65" y="47">
          shoppers
        </text>
        <text x="217" y="28">
          Form shown?
        </text>
        <text x="217" y="47">
          Side check
        </text>
        <text x="65" y="118">
          Join by shopper
        </text>
        <text x="217" y="108">
          Confirmed
        </text>
        <text x="217" y="127">
          orders
        </text>
        <text x="138" y="190">
          Buyers ÷ assigned shoppers
        </text>
      </svg>
      <details>
        <summary>Diagram as text</summary>
        <p>
          Keep every assigned shopper. Join confirmed orders directly to that list by shopper, including shoppers with
          no order. Divide shoppers who bought by shoppers assigned. Check the form-shown log separately to diagnose
          delivery; a missing exposure never removes a shopper from the denominator.
        </p>
      </details>
    </figure>
  );
}
