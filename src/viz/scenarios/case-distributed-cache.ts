import type {FlowScenario} from './types';

export const caseDistributedCache: FlowScenario = {
  title: 'A cache machine dies at noon, and the database survives',
  objective: 'Name the links of the chain from a dead shard to a dead database, and what stops each one.',
  simplified:
    'Only one of twelve shards is drawn, and only one tenant. Numbers are per second and stay the same for the whole time. The dead machine also held shards of other tenants, whose databases go through the same.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'app', name: 'Offers', x: 60, y: 46},
    {id: 'shard', name: 'Shard 7', x: 300, y: 46},
    {id: 'db', name: 'Database', x: 60, y: 210},
    {id: 'copy', name: 'Its copy', x: 300, y: 210},
  ],
  steps: [
    {
      title: '12:00:00: all is well',
      text: 'The 60 instances of Offers send 12,500 reads per second to shard 7, and 96% are hits. Over all twelve shards, 6,000 misses per second go to the database. It can handle 10,000.',
      nodes: {
        app: {look: 'client', detail: '60 programs'},
        shard: {look: 'server', detail: 'primary'},
        db: {look: 'server', detail: '6,000/s'},
        copy: {look: 'server', detail: 'follows'},
      },
      messages: [
        {from: 'app', to: 'shard', label: '12,500/s'},
        {from: 'app', to: 'db', label: '6,000/s'},
        {from: 'shard', to: 'copy', label: 'changes'},
      ],
    },
    {
      title: '12:00:01: the machine dies',
      text: 'Shard 7 is silent. Its copy in another hall has nearly all entries, but it may not take over yet: silence could be a short pause. For some seconds, nobody serves these keys. Every read waits 20 milliseconds and gets nothing.',
      nodes: {shard: {look: 'down', detail: undefined}},
      messages: [{from: 'app', to: 'shard', label: 'no answer'}],
    },
    {
      title: 'What would happen without protection',
      text: 'The 12,000 lost hits go to the database: 18,000 queries, but it can do 10,000. Answers come too late, programs ask up to three times, and nothing gets stored. This would continue even after the shard is back.',
      nodes: {db: {detail: '54,000/s?'}},
      messages: [{from: 'app', to: 'db', label: '3 tries each'}],
    },
    {
      title: 'First stop: do not wait for the dead',
      text: 'Now the real design. After 10 failures, about 70 milliseconds, the library in each instance stops asking shard 7. Only one test per second still goes there. No reader waits for it any more.',
      nodes: {app: {detail: 'breaker on'}, db: {detail: '6,000/s'}},
      messages: [{from: 'app', to: 'shard', label: '1 test/s'}],
    },
    {
      title: 'Second stop: use the spare copies',
      text: 'Each instance still has popular entries in its own memory, up to 5 minutes old. They answer about half of the lost reads, marked as “spare”. So 6,000 additional queries remain instead of 12,000.',
      nodes: {app: {detail: 'spares used'}, db: {detail: '12,000/s?'}},
    },
    {
      title: 'Third stop: limited loads, no repeats',
      text: 'Now 12,000 queries per second want to reach the database. Only 180 may run at a time, which lets 9,000 per second through. The other 3,000 get “refused”: the page appears without this price, and nobody asks again.',
      nodes: {app: {detail: '2% refused'}, db: {detail: '9,000/s'}},
      messages: [{from: 'app', to: 'db', label: '9,000/s'}],
    },
    {
      title: '12:00:09: the copy takes over',
      text: 'After 5 seconds of silence, the other primaries agree that shard 7 is dead, and vote for its copy. The libraries learn the new address. The entries are there, so 96% are hits again. The database falls back to 6,000.',
      nodes: {app: {detail: '60 programs'}, db: {detail: '6,000/s'}, copy: {detail: 'primary'}},
      messages: [
        {from: 'app', to: 'copy', label: '12,500/s'},
        {from: 'app', to: 'db', label: '6,000/s'},
      ],
    },
    {
      title: 'Some minutes later: two copies again',
      text: 'Until now, a second failure would have lost the entries. The controller starts a new process on another machine, and it loads all entries from the new primary, not from the database. Then the halls are balanced again.',
      nodes: {shard: {look: 'server', detail: 'new copy'}},
      messages: [{from: 'copy', to: 'shard', label: 'all entries'}],
    },
  ],
};
