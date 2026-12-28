import type {FlowScenario} from './types';

export const caseVideoStreaming: FlowScenario = {
  title: 'One delivery network slows down in the evening',
  objective:
    'Explain how viewers move to the second network, and why the storage behind it is not flooded when its caches are partly empty.',
  simplified:
    'Only the region South is drawn. The numbers on the arrows are traffic in Gbit/s at one moment, and the hit rates behind them are assumptions of this case.',
  width: 360,
  height: 370,
  nodes: [
    {id: 'viewers', name: 'Viewers', x: 56, y: 160},
    {id: 'steering', name: 'Steering', x: 56, y: 310},
    {id: 'a', name: 'CDN A', x: 180, y: 50},
    {id: 'b', name: 'CDN B', x: 180, y: 240},
    {id: 'shield', name: 'Shield', x: 304, y: 150},
    {id: 'storage', name: 'Storage', x: 304, y: 310},
  ],
  steps: [
    {
      title: '20:00, a normal Sunday',
      text: 'In the region South, 24,000 people watch and need 60 Gbit/s. Network A carries 42 of them. Network B carries 18, on purpose: its caches stay warm, and we know every day that it works.',
      nodes: {
        viewers: {look: 'client', detail: 'playing'},
        steering: {look: 'server', detail: 'A, then B'},
        a: {look: 'server', detail: 'healthy'},
        b: {look: 'server', detail: 'healthy'},
        shield: {look: 'server', detail: 'warm'},
        storage: {look: 'server', detail: 'calm'},
      },
      messages: [
        {from: 'a', to: 'viewers', label: '42 Gbit/s'},
        {from: 'b', to: 'viewers', label: '18 Gbit/s'},
      ],
    },
    {
      title: '20:02, network A becomes slow',
      text: 'Segments from A arrive too late, but no request fails outright. Each player first asks for a lower quality. Then it lives on its buffer of 30 seconds. When that is used up, the picture stops.',
      nodes: {a: {detail: 'slow'}, viewers: {detail: 'draining'}},
      messages: [{from: 'a', to: 'viewers', label: 'too late'}],
    },
    {
      title: '20:03, some players help themselves',
      text: 'A player that cannot get even the lowest quality in time puts A aside for two minutes and continues with B. It needs no permission. This saves the viewers who are hit hardest, before any alarm has gone off.',
      nodes: {viewers: {detail: 'some stop'}},
      messages: [{from: 'b', to: 'viewers', label: 'first ones'}],
    },
    {
      title: '20:04, the reports show a pattern',
      text: 'Players report their stops every 30 seconds. For two minutes, viewers in South on A stop far more often than viewers in South on B. So neither the app nor the storage is to blame. It is A, in one region.',
      messages: [{from: 'viewers', to: 'steering', label: 'reports'}],
    },
    {
      title: '20:05, viewers move in three steps',
      text: 'The steering service now names B first: for a quarter of the viewers on A, a minute later for half, then for all. Players ask it every 60 seconds, so by 20:08 everyone has the new order.',
      nodes: {steering: {detail: 'B, then A'}},
      messages: [{from: 'steering', to: 'viewers', label: 'B first'}],
    },
    {
      title: 'B misses more than usual',
      text: 'B now carries all 60 Gbit/s. It has the popular videos, but not everything that people on A were watching. For the moved traffic we assume 75% hits instead of 94%. The load on the shield grows from 9 to 17 Gbit/s.',
      nodes: {b: {detail: '60 Gbit/s'}, viewers: {detail: 'playing'}},
      messages: [
        {from: 'b', to: 'viewers', label: '60 Gbit/s'},
        {from: 'shield', to: 'b', label: 'misses'},
      ],
    },
    {
      title: 'The shield keeps the storage calm',
      text: 'Both networks have always used the same shield. So it already holds most of what A had fetched, and it turns many equal requests into one. The storage delivers about 6 Gbit/s instead of 3, and nobody notices.',
      nodes: {shield: {detail: '17 Gbit/s'}, storage: {detail: '6 Gbit/s'}},
      messages: [{from: 'storage', to: 'shield', label: 'the rest'}],
    },
    {
      title: 'The next day, the way back',
      text: 'A has been healthy for hours, but its caches in South have gone cold. So viewers return slowly, 10% more every ten minutes, and never during the evening peak. A quick return would cause the same rush again.',
      nodes: {
        a: {detail: 'healthy'},
        b: {detail: 'healthy'},
        steering: {detail: 'A, then B'},
        shield: {detail: 'warm'},
        storage: {detail: 'calm'},
      },
      messages: [{from: 'a', to: 'viewers', label: '10% more'}],
    },
  ],
};
