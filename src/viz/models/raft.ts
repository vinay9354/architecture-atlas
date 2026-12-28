/**
 * A small, deterministic model of Raft leader election and log replication.
 *
 * Follows the rules in Figure 2 of Ongaro and Ousterhout, "In Search of an Understandable
 * Consensus Algorithm (Extended Version)", 2014. Time moves in ticks; one tick has no fixed length.
 *
 * Left out on purpose: snapshots, membership changes, pre-vote, reads, and batching. A crash loses
 * what a real server keeps only in memory; the term, the vote and the log survive, as on disk.
 */
import {nextRandom} from './random';

export type Role = 'follower' | 'candidate' | 'leader';
export interface LogEntry {
  term: number;
  command: string;
}
export interface Server {
  id: number;
  up: boolean;
  role: Role;
  // Kept on disk: survives a crash.
  term: number;
  votedFor: number | null;
  log: LogEntry[];
  // Kept in memory: lost in a crash.
  commitIndex: number; // how many entries from the start of the log are known to be committed
  timer: number; // ticks until an election (follower, candidate) or the next heartbeat (leader)
  votes: number[];
  nextIndex: number[];
  matchIndex: number[];
}
interface Envelope {
  id: number;
  from: number;
  to: number;
  term: number;
  sentAt: number;
  arrivesAt: number;
}
export type Message = Envelope &
  (
    | {type: 'vote-request'; lastIndex: number; lastTerm: number}
    | {type: 'vote-reply'; granted: boolean}
    | {type: 'append'; prevIndex: number; prevTerm: number; entries: LogEntry[]; commitIndex: number}
    | {type: 'append-reply'; success: boolean; matchIndex: number}
  );
type Unsent<T> = T extends unknown ? Omit<T, 'id' | 'term' | 'sentAt' | 'arrivesAt'> : never;

export type EventKind = 'election' | 'leader' | 'commit' | 'write' | 'refused' | 'fault' | 'overwrite';
export interface RaftEvent {
  id: number;
  tick: number;
  kind: EventKind;
  text: string;
}
export interface RaftState {
  tick: number;
  random: number;
  nextId: number;
  servers: Server[];
  messages: Message[];
  events: RaftEvent[];
  /** Servers can talk only when their group number is the same. */
  groups: number[];
}

export const TIMING = {
  latency: 6,
  heartbeat: 16,
  electionMin: 40,
  electionMax: 80,
} as const;
const EVENTS_KEPT = 60;

export const serverName = (id: number): string => `S${id + 1}`;
export const majority = (size: number): number => Math.floor(size / 2) + 1;

export function createCluster(size: number, seed = 7): RaftState {
  const state: RaftState = {
    tick: 0,
    random: seed,
    nextId: 1,
    servers: Array.from({length: size}, (_, id) => ({
      id,
      up: true,
      role: 'follower' as const,
      term: 0,
      votedFor: null,
      log: [],
      commitIndex: 0,
      timer: 0,
      votes: [],
      nextIndex: [],
      matchIndex: [],
    })),
    messages: [],
    events: [],
    groups: Array.from({length: size}, () => 0),
  };
  for (const server of state.servers) resetElectionTimer(state, server);
  return state;
}

/** Copies everything this model changes in place. Messages, events and log entries never change. */
function copy(state: RaftState): RaftState {
  return {
    ...state,
    messages: [...state.messages],
    events: [...state.events],
    servers: state.servers.map((server) => ({
      ...server,
      log: [...server.log],
      votes: [...server.votes],
      nextIndex: [...server.nextIndex],
      matchIndex: [...server.matchIndex],
    })),
  };
}

/** Moves the cluster forward by one tick and returns a new state. */
export function step(previous: RaftState): RaftState {
  const state = copy(previous);
  state.tick += 1;

  const due = state.messages.filter((m) => m.arrivesAt <= state.tick);
  state.messages = state.messages.filter((m) => m.arrivesAt > state.tick);
  for (const message of due) {
    const receiver = state.servers[message.to]!;
    if (receiver.up && connected(state, message.from, message.to)) receive(state, receiver, message);
  }

  for (const server of state.servers) {
    if (!server.up) continue;
    server.timer -= 1;
    if (server.timer > 0) continue;
    if (server.role === 'leader') sendToAll(state, server);
    else startElection(state, server);
  }
  return state;
}

/** Runs until something worth explaining happens, or until `limit` ticks have passed. */
export function stepToNextEvent(previous: RaftState, limit = 400): RaftState {
  let state = previous;
  const lastEvent = previous.nextId;
  for (let i = 0; i < limit; i += 1) {
    state = step(state);
    if (state.events.some((event) => event.id >= lastEvent)) return state;
  }
  return state;
}

/** A client sends a command to one server. Only a server that believes it is the leader accepts it. */
export function clientWrite(previous: RaftState, id: number, command: string): RaftState {
  const state = copy(previous);
  const server = state.servers[id]!;
  if (!server.up) {
    record(state, 'refused', `${serverName(id)} is down, so the client gets no answer.`);
  } else if (server.role !== 'leader') {
    record(state, 'refused', `${serverName(id)} is not the leader, so it does not accept the write.`);
  } else {
    server.log.push({term: server.term, command});
    server.matchIndex[id] = server.log.length;
    record(state, 'write', `${serverName(id)} adds “${command}” to its own log. It is not committed yet.`);
    sendToAll(state, server);
    advanceCommit(state, server);
  }
  return state;
}

export function setUp(previous: RaftState, id: number, up: boolean): RaftState {
  const state = copy(previous);
  const server = state.servers[id]!;
  if (server.up === up) return state;
  server.up = up;
  server.role = 'follower';
  server.commitIndex = 0;
  server.votes = [];
  server.nextIndex = [];
  server.matchIndex = [];
  resetElectionTimer(state, server);
  // Messages already sent by a server that crashes still arrive; those addressed to it are lost.
  record(
    state,
    'fault',
    up ? `${serverName(id)} restarts with the term, vote and log it had on disk.` : `${serverName(id)} crashes.`,
  );
  return state;
}

/** Splits the network. Servers with the same group number can still reach each other. */
export function setGroups(previous: RaftState, groups: number[]): RaftState {
  const state = copy(previous);
  state.groups = [...groups];
  const sides = [...new Set(groups)].map((group) =>
    state.servers
      .filter((s) => groups[s.id] === group)
      .map((s) => serverName(s.id))
      .join(', '),
  );
  record(
    state,
    'fault',
    sides.length === 1
      ? 'The network heals. Every server can talk to every other.'
      : `The network splits: ${sides.join(' | ')}.`,
  );
  return state;
}

export const connected = (state: RaftState, a: number, b: number): boolean => state.groups[a] === state.groups[b];

/** The leader with the highest term, if any. An older leader may still exist behind a partition. */
export function currentLeader(state: RaftState): Server | undefined {
  return state.servers.filter((s) => s.up && s.role === 'leader').sort((a, b) => b.term - a.term)[0];
}

function resetElectionTimer(state: RaftState, server: Server): void {
  const {value, state: random} = nextRandom(state.random);
  state.random = random;
  server.timer = TIMING.electionMin + Math.floor(value * (TIMING.electionMax - TIMING.electionMin + 1));
}

function record(state: RaftState, kind: EventKind, text: string): void {
  state.events.push({id: state.nextId++, tick: state.tick, kind, text});
  if (state.events.length > EVENTS_KEPT) state.events.shift();
}

function send(state: RaftState, message: Unsent<Message>): void {
  state.messages.push({
    ...message,
    id: state.nextId++,
    term: state.servers[message.from]!.term,
    sentAt: state.tick,
    arrivesAt: state.tick + TIMING.latency,
  } as Message);
}

function startElection(state: RaftState, server: Server): void {
  server.role = 'candidate';
  server.term += 1;
  server.votedFor = server.id;
  server.votes = [server.id];
  resetElectionTimer(state, server);
  record(
    state,
    'election',
    `${serverName(server.id)} hears no leader. It starts an election for term ${server.term} and votes for itself.`,
  );
  for (const peer of state.servers) {
    if (peer.id === server.id) continue;
    send(state, {
      type: 'vote-request',
      from: server.id,
      to: peer.id,
      lastIndex: server.log.length,
      lastTerm: server.log.at(-1)?.term ?? 0,
    });
  }
}

function sendToAll(state: RaftState, leader: Server): void {
  leader.timer = TIMING.heartbeat;
  for (const peer of state.servers) if (peer.id !== leader.id) sendAppend(state, leader, peer.id);
}

function sendAppend(state: RaftState, leader: Server, to: number): void {
  const prevIndex = leader.nextIndex[to]! - 1;
  send(state, {
    type: 'append',
    from: leader.id,
    to,
    prevIndex,
    prevTerm: leader.log[prevIndex - 1]?.term ?? 0,
    entries: leader.log.slice(prevIndex),
    commitIndex: leader.commitIndex,
  });
}

function receive(state: RaftState, server: Server, message: Message): void {
  // Rule for all servers: a higher term always wins.
  if (message.term > server.term) {
    if (server.role === 'leader') {
      record(
        state,
        'fault',
        `${serverName(server.id)} sees term ${message.term}, higher than its own ${server.term}, and stops being leader.`,
      );
    }
    if (server.role !== 'follower') resetElectionTimer(state, server);
    server.term = message.term;
    server.role = 'follower';
    server.votedFor = null;
    server.votes = [];
  }

  switch (message.type) {
    case 'vote-request': {
      const lastTerm = server.log.at(-1)?.term ?? 0;
      const upToDate =
        message.lastTerm > lastTerm || (message.lastTerm === lastTerm && message.lastIndex >= server.log.length);
      const free = server.votedFor === null || server.votedFor === message.from;
      const granted = message.term === server.term && free && upToDate;
      if (granted) {
        server.votedFor = message.from;
        resetElectionTimer(state, server);
      }
      send(state, {type: 'vote-reply', from: server.id, to: message.from, granted});
      break;
    }
    case 'vote-reply': {
      if (server.role !== 'candidate' || message.term !== server.term || !message.granted) break;
      if (!server.votes.includes(message.from)) server.votes.push(message.from);
      if (server.votes.length >= majority(state.servers.length)) becomeLeader(state, server);
      break;
    }
    case 'append': {
      if (message.term < server.term) {
        send(state, {type: 'append-reply', from: server.id, to: message.from, success: false, matchIndex: 0});
        break;
      }
      server.role = 'follower'; // a candidate accepts the leader of its own term
      server.votes = [];
      resetElectionTimer(state, server);
      const matches = message.prevIndex === 0 || server.log[message.prevIndex - 1]?.term === message.prevTerm;
      if (!matches) {
        send(state, {type: 'append-reply', from: server.id, to: message.from, success: false, matchIndex: 0});
        break;
      }
      message.entries.forEach((entry, i) => {
        const at = message.prevIndex + i;
        const existing = server.log[at];
        if (existing && existing.term !== entry.term) {
          const removed = server.log.splice(at);
          record(
            state,
            'overwrite',
            `${serverName(server.id)} drops ${removed.map((e) => `“${e.command}”`).join(', ')}, which was never committed, and copies the leader's log.`,
          );
        }
        if (!server.log[at]) server.log.push({...entry});
      });
      const matchIndex = message.prevIndex + message.entries.length;
      server.commitIndex = Math.max(server.commitIndex, Math.min(message.commitIndex, matchIndex));
      send(state, {type: 'append-reply', from: server.id, to: message.from, success: true, matchIndex});
      break;
    }
    case 'append-reply': {
      if (server.role !== 'leader' || message.term !== server.term) break;
      if (message.success) {
        server.matchIndex[message.from] = Math.max(server.matchIndex[message.from]!, message.matchIndex);
        server.nextIndex[message.from] = server.matchIndex[message.from]! + 1;
        advanceCommit(state, server);
      } else {
        server.nextIndex[message.from] = Math.max(1, server.nextIndex[message.from]! - 1);
        sendAppend(state, server, message.from);
      }
      break;
    }
  }
}

function becomeLeader(state: RaftState, server: Server): void {
  server.role = 'leader';
  server.nextIndex = state.servers.map(() => server.log.length + 1);
  server.matchIndex = state.servers.map((s) => (s.id === server.id ? server.log.length : 0));
  record(
    state,
    'leader',
    `${serverName(server.id)} has ${server.votes.length} of ${state.servers.length} votes, a majority. It becomes leader for term ${server.term}.`,
  );
  sendToAll(state, server);
}

function advanceCommit(state: RaftState, leader: Server): void {
  for (let index = leader.log.length; index > leader.commitIndex; index -= 1) {
    // Only an entry from the leader's own term is committed by counting copies (paper, section 5.4.2).
    if (leader.log[index - 1]!.term !== leader.term) break;
    const copies = leader.matchIndex.filter((match) => match >= index).length;
    if (copies >= majority(state.servers.length)) {
      const names = leader.log
        .slice(leader.commitIndex, index)
        .map((e) => `“${e.command}”`)
        .join(', ');
      leader.commitIndex = index;
      record(
        state,
        'commit',
        `${names} is on ${copies} of ${state.servers.length} servers. ${serverName(leader.id)} commits it and answers the client.`,
      );
      break;
    }
  }
}
