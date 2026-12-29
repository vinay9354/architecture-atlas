import type {FlowScenario} from './types';

export const caseUrlShortener: FlowScenario = {
  title: 'One link goes viral, and its cache node dies',
  objective: 'Explain why one lost cache node can stop every link, and which small copy prevents it.',
  simplified:
    'The six redirect servers are drawn as one, and so are the two database copies. Both designs live through the same second, one after the other.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'phones', name: 'Phones', x: 56, y: 46},
    {id: 'others', name: 'Nodes 1, 3', x: 56, y: 236},
    {id: 'servers', name: 'Servers', x: 180, y: 141},
    {id: 'node2', name: 'Node 2', x: 304, y: 46},
    {id: 'db', name: 'Database', x: 304, y: 236},
  ],
  steps: [
    {
      title: '20:00: an ordinary evening',
      text: 'People open 1,160 links a second. Three cache nodes hold a third of the links each. They answer 85 of 100 requests, so the database gets only 174 lookups a second. It can do 3,000.',
      nodes: {
        phones: {look: 'client', detail: '1,160/s'},
        others: {look: 'server', detail: '2/3 links'},
        servers: {look: 'server', detail: 'ready'},
        node2: {look: 'server', detail: '1/3 links'},
        db: {look: 'server', detail: '174/s'},
      },
      messages: [{from: 'phones', to: 'servers', label: 'open links'}],
    },
    {
      title: '20:10: one link goes viral',
      text: 'A television show puts a short link on the screen. That link alone gets 4,000 opens a second. It lives on node 2, which answers every time. The database notices nothing.',
      nodes: {phones: {detail: '5,160/s'}, node2: {detail: 'viral'}},
      messages: [
        {from: 'phones', to: 'servers', label: '+ 4,000/s'},
        {from: 'node2', to: 'servers', label: 'destination'},
      ],
    },
    {
      title: '20:12: node 2 dies, in the first draft',
      text: 'First the design without protection. Node 2 stops. Its links have no copy left, and nobody remembers the viral one. Every request for them now goes to the database.',
      nodes: {node2: {look: 'down', detail: undefined}, db: {detail: '4,503/s'}},
      messages: [{from: 'servers', to: 'db', label: '4,503/s'}],
    },
    {
      title: 'Every link suffers, not only one',
      text: 'The database finishes 3,000 lookups a second, so 1,500 more wait after each second. Ten seconds later, 15,000 are waiting, and each new one waits 5 seconds. People tap again. Links that never lived on node 2 fail too.',
      nodes: {phones: {detail: 'tap again'}, servers: {detail: 'timeouts'}, db: {detail: 'overrun'}},
      messages: [{from: 'phones', to: 'servers', label: 'again'}],
    },
    {
      title: '20:12 again, in the final design',
      text: 'The same second once more. Each redirect server has kept the viral link in its own memory for up to a minute. Node 2 is gone, but the 4,000 opens a second never needed it.',
      nodes: {phones: {detail: '5,160/s'}, servers: {detail: 'own copy'}, db: {detail: '174/s'}},
      messages: [{from: 'servers', to: 'phones', label: '302'}],
    },
    {
      title: 'The minute ends: one question per server',
      text: 'When its copy is a minute old, a server sends one request to renew it. That request waits 10 milliseconds for node 2 and then asks the database. Everybody else gets the old copy meanwhile. Six servers make six lookups a minute.',
      messages: [
        {from: 'servers', to: 'db', label: '1 lookup'},
        {from: 'servers', to: 'phones', label: 'old copy'},
      ],
    },
    {
      title: 'The other links of node 2',
      text: 'They are opened too rarely to be in the memory of a server. Their 329 requests a second go to the database, on top of the usual 174. That makes 503, a sixth of what it can do. Nobody notices.',
      nodes: {db: {detail: '503/s'}},
      messages: [{from: 'servers', to: 'db', label: '503/s'}],
    },
    {
      title: '20:17: an empty node takes over',
      text: 'A new node 2 starts with nothing in it. Each link that is looked up in the database is stored there again. The popular ones come first, by themselves, and the load on the database sinks back.',
      nodes: {servers: {detail: 'ready'}, node2: {look: 'server', detail: 'filling'}, db: {detail: 'falling'}},
      messages: [
        {from: 'db', to: 'servers', label: 'link'},
        {from: 'servers', to: 'node2', label: 'store it'},
      ],
    },
  ],
};
