import type {FlowScenario} from './types';

export const caseSearchEngine: FlowScenario = {
  title: 'Twelve polite crawlers, one overloaded museum',
  objective: 'Explain why every machine kept its limit, and the website still went down.',
  simplified:
    'The first draft of the design, with an invented release. The museum’s server answers 10 requests per second, one after another. All other websites are left out.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'queues', name: 'Queues', x: 60, y: 46},
    {id: 'crawlers', name: 'Crawlers', x: 300, y: 46},
    {id: 'visitors', name: 'Visitors', x: 60, y: 200},
    {id: 'museum', name: 'Museum', x: 300, y: 200},
  ],
  steps: [
    {
      title: '13:00: the trial looks fine',
      text: 'A new release sorts pages by full host name. The museum has 400 names, one for each village, on one small server. Its single queue becomes 400. The release runs on one of 12 machines, and that machine’s gate allows 2 requests per second. Nobody notices.',
      nodes: {
        queues: {look: 'server', detail: 'trial'},
        crawlers: {look: 'server', detail: '1 new'},
        visitors: {look: 'client', detail: 'fine'},
        museum: {look: 'server', detail: '2 per s'},
      },
      messages: [{from: 'crawlers', to: 'museum', label: '2 per second'}],
    },
    {
      title: '14:00:00: all 12 machines get the release',
      text: 'Now the 400 queues are spread over all machines. Each gate counts only its own requests, and each allows 2 per second. Together that is 24, for a server that can answer 10.',
      nodes: {queues: {detail: '400 queues'}, crawlers: {detail: '12 new'}, museum: {detail: '24 per s'}},
      messages: [
        {from: 'queues', to: 'crawlers', label: '400 “sites”'},
        {from: 'crawlers', to: 'museum', label: '12 × 2 per s'},
      ],
    },
    {
      title: '14:00:30: visitors wait too',
      text: 'Requests pile up in front of the museum’s server. Visitors stand in the same line. A page that took a tenth of a second now takes more than 20. This is the damage, and it hits people who never heard of the search engine.',
      nodes: {visitors: {detail: 'waiting'}, museum: {detail: 'overrun'}},
      messages: [{from: 'visitors', to: 'museum', label: 'no answer'}],
    },
    {
      title: '14:00:54: the brake stops all 12',
      text: 'After 51 seconds the first requests run into the 30-second limit. Each gate stops for an hour after five such timeouts from one address. Within 3 seconds all 12 have stopped. About 900 requests were sent.',
      nodes: {crawlers: {detail: 'paused 1 h'}},
      messages: [{from: 'museum', to: 'crawlers', label: 'timeouts'}],
    },
    {
      title: '14:01:30: the museum is back',
      text: 'The server has worked through its line, and visitors get pages again. Nobody at the search engine knows yet. The brake needs no person, and that is why the damage lasted a minute and a half, not twelve minutes.',
      nodes: {visitors: {detail: 'fine'}, museum: {detail: 'calm'}},
      messages: [{from: 'museum', to: 'visitors', label: 'pages'}],
    },
    {
      title: '14:12: a person stops all crawling',
      text: 'At 14:05 an alarm says that 600 addresses are paused; 40 is normal. The engineer on call does not search for the cause first. She stops the whole crawler. Searches go on, because the index does not need it.',
      nodes: {queues: {detail: 'stopped'}, crawlers: {detail: 'stopped'}},
    },
    {
      title: '14:35: the old release crawls again',
      text: 'The queues are sorted in the new way, so the old release cannot use them. It throws them away and builds them again from the page table. The museum is one site again, with one queue. After its pause it gets one single request as a test.',
      nodes: {queues: {detail: '1 queue'}, crawlers: {detail: '12 old'}},
      messages: [
        {from: 'queues', to: 'crawlers', label: '1 site'},
        {from: 'crawlers', to: 'museum', label: '1 test'},
      ],
    },
  ],
};
