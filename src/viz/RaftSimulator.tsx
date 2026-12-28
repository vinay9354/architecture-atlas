import {useEffect, useState} from 'react';
import {
  clientWrite,
  connected,
  createCluster,
  currentLeader,
  majority,
  serverName,
  setGroups,
  setUp,
  step,
  stepToNextEvent,
  TIMING,
  type Message,
  type RaftState,
  type Server,
} from './models/raft';
import VisualFrame from './players/VisualFrame';
import {between, ServerNode} from './theme/ServerNode';
import styles from './RaftSimulator.module.css';

const WIDTH = 360;
const HEIGHT = 330;
const CENTER = {x: WIDTH / 2, y: 172};
const RADIUS = 122;
const SPEEDS = {Slow: 5, Normal: 12, Fast: 36};
const EVENTS_SHOWN = 5;
/** Fixed, so every reader sees the same run. With this seed the first two elections have one candidate. */
const SEED = 38;

type Mode = 'paused' | 'playing' | 'until-event';
interface View {
  raft: RaftState;
  /** How far we are into the next tick, for smooth movement. */
  part: number;
  mode: Mode;
}

const position = (id: number, size: number): {x: number; y: number} => {
  const angle = (id / size) * 2 * Math.PI - Math.PI / 2;
  return {x: CENTER.x + RADIUS * Math.cos(angle), y: CENTER.y + RADIUS * Math.sin(angle)};
};
const lastEvent = (raft: RaftState): number => raft.events.at(-1)?.id ?? 0;
const fresh = (size: number): View => ({raft: createCluster(size, SEED), part: 0, mode: 'paused'});

export default function RaftSimulator() {
  const [size, setSize] = useState(5);
  const [speed, setSpeed] = useState<keyof typeof SPEEDS>('Normal');
  const [writes, setWrites] = useState(1);
  const [view, setView] = useState<View>(() => fresh(5));
  const {raft, part, mode} = view;
  const moving = mode !== 'paused';

  useEffect(() => {
    if (!moving) return undefined;
    let before = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const elapsed = Math.min(now - before, 100) / 1000;
      before = now;
      setView((v) => advance(v, elapsed * SPEEDS[speed]));
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [moving, speed]);

  const change = (action: (raft: RaftState) => RaftState): void => setView((v) => ({...v, raft: action(v.raft)}));
  const restart = (servers: number): void => {
    setSize(servers);
    setWrites(1);
    setView(fresh(servers));
  };
  const nextEvent = (): void => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setView((v) => (still ? {raft: stepToNextEvent(v.raft), part: 0, mode: 'paused'} : {...v, mode: 'until-event'}));
  };

  const leader = currentLeader(raft);
  const split = raft.groups.some((group) => group !== raft.groups[0]);
  const cutOff = (): void =>
    change((r) => {
      const target = currentLeader(r)?.id ?? 0;
      const friend = size > 3 ? (target + 1) % size : target;
      return setGroups(
        r,
        r.groups.map((_, id) => (id === target || id === friend ? 1 : 0)),
      );
    });

  return (
    <VisualFrame
      title="Raft simulator"
      objective="Predict whether a cluster can still accept writes after a failure, then check."
      simplified="Time is slowed down a lot. Every message takes the same time to arrive. There are no snapshots, membership changes or reads, and a new leader does not write the empty entry that real ones do.">
      <div className={styles.controls}>
        <button
          type="button"
          className="atlas-button"
          data-primary
          onClick={nextEvent}
          disabled={mode === 'until-event'}>
          Next event
        </button>
        <button
          type="button"
          className="atlas-button"
          onClick={() => setView((v) => ({...v, mode: moving ? 'paused' : 'playing'}))}>
          {moving ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="atlas-button"
          onClick={() =>
            split
              ? change((r) =>
                  setGroups(
                    r,
                    r.groups.map(() => 0),
                  ),
                )
              : cutOff()
          }>
          {split ? 'Heal the network' : 'Cut the leader off'}
        </button>
        <button type="button" className="atlas-button" onClick={() => restart(size)}>
          Start over
        </button>
        <label>
          Servers{' '}
          <select value={size} onChange={(event) => restart(Number(event.target.value))}>
            {[3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          Speed{' '}
          <select value={speed} onChange={(event) => setSpeed(event.target.value as keyof typeof SPEEDS)}>
            {Object.keys(SPEEDS).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.stage}>
        <div>
          <Picture raft={raft} part={part} />
          <Key />
        </div>
        <div className={styles.story}>
          <p className={styles.health} data-ok={canCommit(raft)}>
            {canCommit(raft)
              ? `A majority (${majority(size)} of ${size}) can talk to each other, so writes can commit.`
              : `No ${majority(size)} of the ${size} servers can talk to each other, so nothing can commit.`}
          </p>
          <div
            className={styles.events}
            role="log"
            aria-label="What happened"
            aria-live={mode === 'playing' ? 'off' : 'polite'}>
            {raft.events.length === 0 && (
              <p>Nobody leads yet. Each server is waiting for a random time. Press “Next event”.</p>
            )}
            <ul>
              {raft.events
                .slice(-EVENTS_SHOWN)
                .reverse()
                .map((event) => (
                  <li key={event.id}>{event.text}</li>
                ))}
            </ul>
          </div>
        </div>
      </div>

      <ul className={styles.servers} aria-label="Servers">
        {raft.servers.map((server) => (
          <ServerRow
            key={server.id}
            server={server}
            newest={server.id === leader?.id}
            onWrite={() => {
              change((r) => clientWrite(r, server.id, `x=${writes}`));
              if (server.role === 'leader') setWrites(writes + 1);
            }}
            onToggle={() => change((r) => setUp(r, server.id, !server.up))}
          />
        ))}
      </ul>
    </VisualFrame>
  );
}

function advance(view: View, ticks: number): View {
  let {raft, mode} = view;
  let part = view.part + ticks;
  const seen = lastEvent(raft);
  while (part >= 1) {
    raft = step(raft);
    part -= 1;
    if (mode === 'until-event' && lastEvent(raft) !== seen) return {raft, part: 0, mode: 'paused'};
  }
  return {raft, part, mode};
}

/** True when some group of connected, running servers is a majority of the whole cluster. */
function canCommit(raft: RaftState): boolean {
  return raft.groups.some(
    (group) => raft.servers.filter((s) => s.up && raft.groups[s.id] === group).length >= majority(raft.servers.length),
  );
}

function ServerRow({
  server,
  newest,
  onWrite,
  onToggle,
}: {
  server: Server;
  newest: boolean;
  onWrite: () => void;
  onToggle: () => void;
}) {
  const name = serverName(server.id);
  const role = !server.up ? 'down' : server.role === 'leader' && !newest ? 'leader (out of date)' : server.role;
  return (
    <li>
      <span className={styles.who}>
        <strong>{name}</strong> {role}, term {server.term}
      </span>
      <span className={styles.log}>
        {server.log.length === 0 && <span className={styles.empty}>empty log</span>}
        {server.log.map((entry, i) => {
          const committed = i < server.commitIndex;
          return (
            <span key={i} className={committed ? styles.committed : styles.pending}>
              {entry.command}
              <small> t{entry.term}</small>
              <span className={styles.hidden}>{committed ? ' committed' : ' not known to be committed'}</span>
            </span>
          );
        })}
      </span>
      <span className={styles.actions}>
        <button type="button" className="atlas-button" onClick={onWrite} aria-label={`Write to ${name}`}>
          Write
        </button>
        <button
          type="button"
          className="atlas-button"
          onClick={onToggle}
          aria-label={`${server.up ? 'Crash' : 'Restart'} ${name}`}>
          {server.up ? 'Crash' : 'Restart'}
        </button>
      </span>
    </li>
  );
}

function Picture({raft, part}: {raft: RaftState; part: number}) {
  const size = raft.servers.length;
  const now = raft.tick + part;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      <Cut raft={raft} />
      {raft.messages.map((message) => {
        const progress = Math.min(1, (now - message.sentAt) / TIMING.latency);
        const blocked = !connected(raft, message.from, message.to);
        const at = between(
          position(message.from, size),
          position(message.to, size),
          blocked ? Math.min(progress, 0.5) : progress,
        );
        return (
          <g
            key={message.id}
            transform={`translate(${at.x} ${at.y})`}
            opacity={blocked && progress > 0.5 ? 2 - 2 * progress : 1}>
            <Glyph kind={blocked && progress > 0.5 ? 'lost' : glyphOf(message)} />
          </g>
        );
      })}
      {raft.servers.map((server) => (
        <ServerNode
          key={server.id}
          {...position(server.id, size)}
          name={serverName(server.id)}
          look={server.up ? server.role : 'down'}
          detail={`term ${server.term}`}
          timer={server.up && server.role !== 'leader' ? (server.timer - part) / TIMING.electionMax : undefined}
        />
      ))}
    </svg>
  );
}

/** A line between the two sides of a split network. */
function Cut({raft}: {raft: RaftState}) {
  const side = raft.servers.filter((s) => raft.groups[s.id] === 1);
  if (side.length === 0) return null;
  const points = side.map((s) => position(s.id, raft.servers.length));
  const dx = points.reduce((sum, p) => sum + p.x - CENTER.x, 0);
  const dy = points.reduce((sum, p) => sum + p.y - CENTER.y, 0);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <line
      className={styles.cut}
      transform={`translate(${CENTER.x} ${CENTER.y}) rotate(${angle})`}
      x1={RADIUS * 0.25}
      x2={RADIUS * 0.25}
      y1={-150}
      y2={150}
    />
  );
}

type GlyphKind = 'heartbeat' | 'entries' | 'ask' | 'yes' | 'no' | 'ack' | 'lost';

function glyphOf(message: Message): GlyphKind {
  switch (message.type) {
    case 'append':
      return message.entries.length > 0 ? 'entries' : 'heartbeat';
    case 'append-reply':
      return message.success ? 'ack' : 'no';
    case 'vote-request':
      return 'ask';
    case 'vote-reply':
      return message.granted ? 'yes' : 'no';
  }
}

/** Each kind of message has its own shape, so color is never the only difference. */
function Glyph({kind}: {kind: GlyphKind}) {
  switch (kind) {
    case 'heartbeat':
      return <circle r={5} className={styles.hollow} />;
    case 'ack':
      return <circle r={3} className={styles.solid} />;
    case 'entries':
      return <rect x={-7} y={-7} width={14} height={14} rx={2} className={styles.solid} />;
    case 'ask':
      return <path d="M0-9 9 0 0 9-9 0z" className={styles.vote} />;
    case 'yes':
      return <path d="M-6 0-2 5 7-5" className={styles.yes} />;
    case 'no':
    case 'lost':
      return <path d="M-5-5 5 5M5-5-5 5" className={styles.no} />;
  }
}

function Key() {
  const items: [GlyphKind, string][] = [
    ['heartbeat', 'heartbeat'],
    ['entries', 'log entry'],
    ['ack', 'confirmed'],
    ['ask', 'vote request'],
    ['yes', 'vote'],
    ['no', 'refused or lost'],
  ];
  return (
    <ul className={styles.key}>
      {items.map(([kind, label]) => (
        <li key={kind}>
          <svg viewBox="-10 -10 20 20" width="18" height="18" aria-hidden="true">
            <Glyph kind={kind} />
          </svg>
          {label}
        </li>
      ))}
      <li>
        <svg viewBox="-10 -10 20 20" width="18" height="18" aria-hidden="true">
          <circle r={7} className={styles.timerKey} />
        </svg>
        time until an election
      </li>
    </ul>
  );
}
