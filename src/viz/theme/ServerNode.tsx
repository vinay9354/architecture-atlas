import styles from './shapes.module.css';

export interface ServerNodeProps {
  x: number;
  y: number;
  name: string;
  /** 'client' draws a box; everything else is a server and draws a circle. A plain 'server' has no role to write out. */
  look: 'leader' | 'candidate' | 'follower' | 'down' | 'server' | 'client';
  detail?: string;
  /** 0 to 1: how much of the election timer is left. */
  timer?: number;
}

export const NODE_RADIUS = 33;

/** One look per role, everywhere on the site. The role is always written out, never color alone. */
export function ServerNode({x, y, name, look, detail, timer}: ServerNodeProps) {
  const r = NODE_RADIUS;
  // A box grows with its text, and stops before it reaches the entry drawn beside it.
  const half = Math.min(40, Math.max(r, name.length * 4.3 + 6, (detail?.length ?? 0) * 3 + 5));
  const role = look !== 'client' && look !== 'server';
  const ring = 2 * Math.PI * (r + 6);
  return (
    <g transform={`translate(${x} ${y})`} className={styles[look]}>
      {look === 'client' ? (
        <rect className={styles.body} x={-half} y={-r * 0.75} width={half * 2} height={r * 1.5} rx={6} />
      ) : (
        <circle className={styles.body} r={r} />
      )}
      {timer !== undefined && (
        <circle
          className={styles.timer}
          r={r + 6}
          transform="rotate(-90)"
          strokeDasharray={`${Math.max(0, timer) * ring} ${ring}`}
        />
      )}
      <text
        className={styles.name}
        y={role ? -7 : detail ? -2 : 5}
        style={name.length > 7 ? {fontSize: 12} : undefined}>
        {name}
      </text>
      {role && (
        <text className={styles.role} y={8}>
          {look}
        </text>
      )}
      <text className={styles.role} y={role ? 21 : 14}>
        {detail}
      </text>
    </g>
  );
}

/** The point on a straight line from a to b, leaving room for the shapes at both ends. */
export function between(
  a: {x: number; y: number},
  b: {x: number; y: number},
  progress: number,
  margin = NODE_RADIUS + 10,
): {x: number; y: number} {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const along = (margin + (length - 2 * margin) * progress) / length;
  return {x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along};
}
