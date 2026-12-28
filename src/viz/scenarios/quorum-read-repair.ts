import type {FlowScenario} from './types';

const holds = (text: string, current = true) => [{text, committed: current}];

export const quorumReadRepair: FlowScenario = {
  title: 'A write, a missed copy and a repair',
  objective: 'Explain why a read of two copies finds a write that reached two of three, and who fixes the third.',
  simplified:
    'One record and one writer. The client talks to the copies directly; often a server does this for it. The versions are simple numbers, and nobody keeps a note for the copy that is down.',
  width: 360,
  height: 335,
  nodes: [
    {id: 'client', name: 'Client', x: 180, y: 32},
    {id: 'r1', name: 'R1', x: 58, y: 205},
    {id: 'r2', name: 'R2', x: 180, y: 250},
    {id: 'r3', name: 'R3', x: 302, y: 205},
  ],
  steps: [
    {
      title: 'The client sends the write to all three copies',
      text: 'R1, R2 and R3 each hold version 1 of a record. The client sends version 2 to all of them. R3 is down and gets nothing. The rule here is: a write needs two answers.',
      nodes: {
        client: {look: 'client'},
        r1: {look: 'server', log: holds('v1')},
        r2: {look: 'server', log: holds('v1')},
        r3: {look: 'down', log: holds('v1', false)},
      },
      messages: [
        {from: 'client', to: 'r1', label: 'write v2'},
        {from: 'client', to: 'r2', label: 'write v2'},
      ],
    },
    {
      title: 'Two copies answer, and the write counts as saved',
      text: 'R1 and R2 save version 2 and confirm. Two answers are enough, so the client goes on. Nobody had to elect a new leader because R3 failed. The dashed box shows that R3 holds an old version.',
      nodes: {r1: {log: holds('v2')}, r2: {log: holds('v2')}},
      messages: [
        {from: 'r1', to: 'client', label: 'saved'},
        {from: 'r2', to: 'client', label: 'saved'},
      ],
    },
    {
      title: 'R3 comes back with old data',
      text: 'R3 starts again. It still has version 1, and it does not know that it missed something. If a client asked only R3 now, it would get the old value.',
      nodes: {r3: {look: 'server'}},
    },
    {
      title: 'A client reads from two copies',
      text: 'The rule for reads is also: two answers. This time the client asks R2 and R3. Two were written and two are read, out of three. So at least one copy is in both groups. Here it is R2.',
      messages: [
        {from: 'client', to: 'r2', label: 'read'},
        {from: 'client', to: 'r3', label: 'read'},
      ],
    },
    {
      title: 'The answers differ, and the newest wins',
      text: 'R2 returns version 2 and R3 returns version 1. The version numbers show which one is newer. The client uses version 2, and now it also knows that R3 is behind.',
      messages: [
        {from: 'r2', to: 'client', label: 'v2'},
        {from: 'r3', to: 'client', label: 'v1'},
      ],
    },
    {
      title: 'The client repairs the old copy',
      text: 'The client sends version 2 to R3. This is read repair: a read noticed the difference and fixed it. All three copies are equal again. A record that nobody reads is not repaired this way, so other methods are needed too.',
      nodes: {r3: {log: holds('v2')}},
      messages: [{from: 'client', to: 'r3', label: 'repair: v2'}],
    },
  ],
};
