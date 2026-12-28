import type {FlowScenario} from './types';

const place = (detail: string) => ({look: 'client' as const, detail});
const onDisk = (text: string) => [{text, committed: true}];
const inMemory = (text: string) => [{text, committed: false}];

export const lsmWritePath: FlowScenario = {
  title: 'One write in an LSM tree',
  objective: 'Follow a new value from the client to its final file, and say what the old value costs until then.',
  simplified:
    'One key and two levels. Real stores hold many files in each level, have more levels, and flush and merge many keys at once.',
  width: 360,
  height: 350,
  nodes: [
    {id: 'client', name: 'Client', x: 180, y: 32},
    {id: 'memory', name: 'Memory', x: 70, y: 145},
    {id: 'log', name: 'Log', x: 262, y: 145},
    {id: 'l0', name: 'Level 0', x: 70, y: 272},
    {id: 'l1', name: 'Level 1', x: 262, y: 272},
  ],
  steps: [
    {
      title: 'The write arrives',
      text: 'The client sets key a to 2. An older value, a=1, already sits in a sorted file in level 1. A solid outline means the value is on disk. The store will not touch that old file now.',
      nodes: {
        client: {look: 'client'},
        memory: place('memtable'),
        log: place('on disk'),
        l0: place('on disk'),
        l1: {...place('on disk'), log: onDisk('a=1')},
      },
      messages: [{from: 'client', to: 'log', label: 'a=2'}],
    },
    {
      title: 'The log makes it safe',
      text: 'The store adds the change to the end of the write-ahead log and waits until it is on disk. If the machine loses power now, the change can be read back from the log.',
      nodes: {log: {log: onDisk('a=2')}},
      messages: [{from: 'log', to: 'client', label: 'on disk'}],
    },
    {
      title: 'Memory makes it readable',
      text: 'The store also puts the change into a sorted table in memory, called the memtable. The dashed outline means this copy is only in memory. The client gets its answer. The only disk work so far was one short append.',
      nodes: {memory: {log: inMemory('a=2')}},
      messages: [{from: 'memory', to: 'client', label: 'done'}],
    },
    {
      title: 'A full memtable is flushed',
      text: 'After many writes the memtable is full. The store writes it, in key order, to a new file in level 0. That file never changes again. The part of the log that covered it is no longer needed.',
      nodes: {memory: {log: undefined}, log: {log: undefined}, l0: {log: onDisk('a=2')}},
      messages: [{from: 'memory', to: 'l0', label: 'flush'}],
    },
    {
      title: 'A read looks at the newest place first',
      text: 'The client reads a. The store checks memory and finds nothing, then checks level 0 and finds a=2. It stops there, so it never sees the old a=1. A key that is only in level 1 needs one more step.',
      messages: [{from: 'l0', to: 'client', label: 'a=2'}],
    },
    {
      title: 'Compaction merges the files',
      text: 'In the background the store merges level 0 with the overlapping files of level 1 and writes new files. Only the newest value of each key is kept, so a=1 is gone. Reads get cheaper, but a=2 has now been written to disk a third time.',
      nodes: {l0: {log: undefined}, l1: {log: onDisk('a=2')}},
      messages: [{from: 'l0', to: 'l1', label: 'merge'}],
    },
  ],
};
