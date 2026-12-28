import type {FlowScenario} from './types';

const box = {look: 'client' as const};
const worker = {look: 'client' as const, detail: 'worker'};
/** A number that still counts has a solid outline, an outdated one a dashed outline. */
const number = (text: string, valid = true) => [{text, committed: valid}];

export const leaseFencing: FlowScenario = {
  title: 'Two workers, one lease, and a pause',
  objective: 'Explain how two workers can both believe they hold the lease, and how a number stops the late one.',
  simplified:
    'The lease service never fails, and the storage checks and saves in one step. No worker renews its lease here.',
  width: 360,
  height: 240,
  nodes: [
    {id: 'a', name: 'A', x: 60, y: 46},
    {id: 'b', name: 'B', x: 240, y: 46},
    {id: 'lease', name: 'Leases', x: 60, y: 186},
    {id: 'store', name: 'Storage', x: 240, y: 186},
  ],
  steps: [
    {
      title: 'Worker A gets the lease',
      text: 'A asks the lease service for permission to change the price list. It gets a lease for 10 seconds, and with it the number 33. Every new lease gets a higher number than the one before.',
      nodes: {a: {...worker, log: number('33')}, b: worker, lease: {...box, log: number('33')}, store: box},
      messages: [{from: 'lease', to: 'a', label: 'yours: 33'}],
    },
    {
      title: 'Worker A freezes',
      text: 'A has read the list and worked out new prices. Just before it saves them, the whole program stops, for example to clean up memory. It is not dead, and it does not notice that it stands still.',
      nodes: {a: {detail: 'frozen'}},
    },
    {
      title: 'The lease runs out',
      text: 'After 10 seconds the lease ends. The dashed outline shows that number 33 no longer counts at the lease service. A has not heard about it, so its own number still looks valid to it.',
      nodes: {lease: {log: number('33', false)}},
    },
    {
      title: 'Worker B takes over',
      text: 'B asks for the lease and gets it, with the number 34. From here on, both workers believe that they are the only one allowed to write.',
      nodes: {b: {log: number('34')}, lease: {log: number('34')}},
      messages: [{from: 'lease', to: 'b', label: 'yours: 34'}],
    },
    {
      title: 'Worker B writes, with its number',
      text: 'B sends its new list together with the number 34. The storage saves the list and remembers 34 as the highest number it has seen.',
      nodes: {store: {log: number('34')}},
      messages: [{from: 'b', to: 'store', label: 'save, 34'}],
    },
    {
      title: 'Worker A wakes up and writes too',
      text: 'For A, no time has passed. It continues with the next line of its program and sends its old list with the number 33. Without a check, this would silently replace the work of B.',
      nodes: {a: {detail: 'worker'}},
      messages: [{from: 'a', to: 'store', label: 'save, 33'}],
    },
    {
      title: 'The storage refuses the old number',
      text: 'The storage compares: 33 is lower than 34, so this request comes from an earlier lease. It changes nothing and reports an error. Now A learns that it lost the lease, and stops.',
      nodes: {a: {log: number('33', false)}},
      messages: [{from: 'store', to: 'a', label: 'refused'}],
    },
  ],
};
