import type {FlowScenario} from './types';

const entry = (committed: boolean) => [{text: 'x=1', committed}];

export const raftWrite: FlowScenario = {
  title: 'One write, from request to commit',
  objective: 'Say exactly when a write becomes safe, and why one slow server does not delay it.',
  simplified: 'Three servers, one write, and no failures. Real leaders send many entries at once.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'client', name: 'Client', x: 180, y: 32},
    {id: 's1', name: 'S1', x: 180, y: 150},
    {id: 's2', name: 'S2', x: 62, y: 256},
    {id: 's3', name: 'S3', x: 298, y: 256},
  ],
  steps: [
    {
      title: 'The client sends a write to the leader',
      text: 'S1 is the leader. The client asks it to set x to 1. Followers do not accept writes; they point the client to the leader.',
      nodes: {
        client: {look: 'client'},
        s1: {look: 'leader', detail: 'term 1', log: []},
        s2: {look: 'follower', detail: 'term 1', log: []},
        s3: {look: 'follower', detail: 'term 1', log: []},
      },
      messages: [{from: 'client', to: 's1', label: 'set x=1'}],
    },
    {
      title: 'The leader adds it to its own log',
      text: 'S1 appends the command to the end of its log and saves it to disk. The dashed outline means the entry is not committed: it could still be lost, so S1 does not answer the client yet.',
      nodes: {s1: {log: entry(false)}},
    },
    {
      title: 'The leader copies it to the followers',
      text: 'S1 sends the entry to both followers at the same time. The message also says which entry comes just before it, so a follower can tell whether its log matches.',
      messages: [
        {from: 's1', to: 's2', label: 'append'},
        {from: 's1', to: 's3', label: 'append'},
      ],
    },
    {
      title: 'One follower answers, and that is enough',
      text: 'S2 saves the entry and confirms. S3 is slow and has not answered. S1 and S2 together are two of three servers, which is a majority.',
      nodes: {s2: {log: entry(false)}},
      messages: [{from: 's2', to: 's1', label: 'saved'}],
    },
    {
      title: 'The leader commits and answers the client',
      text: 'The entry is now committed. S1 applies it, so x is 1, and tells the client the write succeeded. The client never waited for S3.',
      nodes: {s1: {log: entry(true)}},
      messages: [{from: 's1', to: 'client', label: 'done'}],
    },
    {
      title: 'The followers learn that it is committed',
      text: 'The next message from S1 says how far the log is committed. S2 and S3 apply the entry too. S1 kept retrying S3 until it had a copy.',
      nodes: {s2: {log: entry(true)}, s3: {log: entry(true)}},
      messages: [
        {from: 's1', to: 's2', label: 'committed: 1'},
        {from: 's1', to: 's3', label: 'committed: 1'},
      ],
    },
  ],
};
