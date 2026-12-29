import type {FlowScenario} from './types';

export const caseGpuInference: FlowScenario = {
  title: 'A better model that needs twice the room',
  objective: 'Explain why refusing requests stops the damage, and why only the old version ends it.',
  simplified:
    'The four copies are one circle, times are rounded, and comments, search and archive are left out. The values come from a small simulation in which every second request that waits 10 seconds is sent again.',
  width: 360,
  height: 300,
  nodes: [
    {id: 'people', name: 'People', x: 60, y: 46},
    {id: 'gateway', name: 'Gateway', x: 300, y: 46},
    {id: 'provider', name: 'Provider', x: 60, y: 160},
    {id: 'writer', name: 'Writer', x: 300, y: 190},
    {id: 'spare', name: 'Spare', x: 160, y: 250},
  ],
  steps: [
    {
      title: '10:00: everything looks normal',
      text: 'Version 8 runs on all four copies since Tuesday. Its answers are better and just as fast. But each conversation needs twice the memory. In a normal busy hour, 59 of 96 GB are full. With version 7 it was 30. Nobody has noticed.',
      nodes: {
        people: {look: 'client', detail: '3 a second'},
        gateway: {look: 'server', detail: '0 waiting'},
        provider: {look: 'client', detail: 'not used'},
        writer: {look: 'server', detail: '59/96 GB'},
        spare: {look: 'server', detail: 'empty'},
      },
      messages: [
        {from: 'people', to: 'gateway', label: 'requests'},
        {from: 'gateway', to: 'writer', label: 'version 8'},
      ],
    },
    {
      title: '10:05:00: breaking news',
      text: 'Requests double to 6 a second. Version 7 would need 59 GB for that. Version 8 needs 119 GB, and there are 96. After 20 seconds, all memory is full and a queue begins.',
      nodes: {people: {detail: '6 a second'}, gateway: {detail: '19 wait'}, writer: {detail: 'full'}},
      messages: [{from: 'people', to: 'gateway', label: 'twice as many'}],
    },
    {
      title: '10:06:00: people ask again',
      text: 'The oldest request has waited 11 seconds. People see an empty box and press the button once more. The first request stays in the queue, so many are now in it twice. Within 40 seconds, the queue grows from 86 to 337.',
      nodes: {gateway: {detail: '337 wait'}},
      messages: [{from: 'people', to: 'gateway', label: 'again!'}],
    },
    {
      title: '10:06:40: alarm, and the first cuts',
      text: 'For one minute, the first token has taken more than 5 seconds. The gateway acts without a person: archive work stops, support questions go to the provider, and requests from closed windows are removed. An engineer is called.',
      nodes: {gateway: {detail: 'cutting'}, provider: {detail: '4 a second'}},
      messages: [{from: 'gateway', to: 'provider', label: 'support only'}],
    },
    {
      title: '10:07: stable, but not healed',
      text: 'The newsroom alone needs 94 of 96 GB, so the queue no longer grows. It does not shrink either. Editors wait about 10 seconds, and whoever would wait longer is told so at once. Their texts may not go to the provider.',
      nodes: {gateway: {detail: '20 wait'}, writer: {detail: '94/96 GB'}},
      messages: [{from: 'gateway', to: 'people', label: 'busy, 15 s'}],
    },
    {
      title: '10:09:30: the engineer finds the reason',
      text: 'One line in the overview is different from last week: 2.75 GB for each newsroom conversation instead of 1.38. The rise began with version 8. She decides to go back, and starts version 7 on the spare GPU. Its weights are on the local disk.',
      nodes: {spare: {detail: 'loads v7'}},
    },
    {
      title: '10:10:30: one old copy is worth two new ones',
      text: 'Version 7 is ready and takes new conversations. Its 24 GB hold as many as 48 GB would with version 8. Half a minute later, the queue is gone.',
      nodes: {spare: {detail: 'v7 ready'}, gateway: {detail: '0 waiting'}},
      messages: [{from: 'gateway', to: 'spare', label: 'new requests'}],
    },
    {
      title: '10:14:30: all copies are back',
      text: 'One after the other, the four copies finish their answers and load version 7, a minute each. Then support comes back from the provider and archive work continues. The spare GPU is empty again.',
      nodes: {
        writer: {detail: '59/96 GB'},
        spare: {detail: 'empty'},
        provider: {detail: 'not used'},
      },
      messages: [{from: 'gateway', to: 'writer', label: 'version 7'}],
    },
  ],
};
