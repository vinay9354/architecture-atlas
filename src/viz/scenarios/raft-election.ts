import type {FlowScenario} from './types';

const all = ['s1', 's2', 's3', 's4', 's5'];
const to = (from: string, targets: string[], label: string) => targets.map((id) => ({from, to: id, label}));

export const raftElection: FlowScenario = {
  title: 'Replacing a leader that crashed',
  objective: 'Explain how the servers agree on a new leader, and why the old one cannot cause harm when it returns.',
  simplified: 'Five servers and one candidate. Two candidates at once is covered in the text below.',
  width: 360,
  height: 330,
  nodes: [
    {id: 's1', name: 'S1', x: 180, y: 46},
    {id: 's2', name: 'S2', x: 307, y: 138},
    {id: 's3', name: 'S3', x: 258, y: 285},
    {id: 's4', name: 'S4', x: 102, y: 285},
    {id: 's5', name: 'S5', x: 53, y: 138},
  ],
  steps: [
    {
      title: 'The leader sends heartbeats',
      text: 'S1 leads term 1. It keeps sending short messages called heartbeats. Each one tells the followers that the leader is alive, and restarts their timers.',
      nodes: {
        s1: {look: 'leader', detail: 'term 1'},
        ...Object.fromEntries(all.slice(1).map((id) => [id, {look: 'follower' as const, detail: 'term 1'}])),
      },
      messages: to('s1', all.slice(1), ''),
    },
    {
      title: 'The leader crashes',
      text: 'The heartbeats stop. The followers cannot tell a crash from a slow network. All they know is that they have heard nothing, and their timers keep running down.',
      nodes: {s1: {look: 'down', detail: ''}},
    },
    {
      title: 'The first timer runs out',
      text: 'Each server picked a random waiting time, and S3 picked the shortest. It moves to term 2, becomes a candidate, votes for itself and asks the others for their votes.',
      nodes: {s3: {look: 'candidate', detail: 'term 2'}},
      messages: to('s3', ['s2', 's4', 's5'], 'vote?'),
    },
    {
      title: 'The others vote',
      text: 'A server votes once per term, and only for a candidate whose log is at least as up to date as its own. S2, S4 and S5 all say yes.',
      nodes: Object.fromEntries(['s2', 's4', 's5'].map((id) => [id, {detail: 'term 2'}])),
      messages: ['s2', 's4', 's5'].map((from) => ({from, to: 's3', label: 'yes'})),
    },
    {
      title: 'A majority makes a leader',
      text: 'S3 needs three votes of five and has four, counting its own. It becomes leader for term 2 and sends heartbeats at once, so nobody else starts an election.',
      nodes: {s3: {look: 'leader'}},
      messages: to('s3', ['s2', 's4', 's5'], ''),
    },
    {
      title: 'The old leader returns and steps aside',
      text: 'S1 restarts with term 1 on its disk. The first message from S3 carries term 2. A higher term always wins, so S1 becomes a follower and copies whatever it missed.',
      nodes: {s1: {look: 'follower', detail: 'term 2'}},
      messages: to('s3', ['s1'], 'term 2'),
    },
  ],
};
