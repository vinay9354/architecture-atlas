import type {FlowScenario} from './types';

const box = {look: 'client' as const};
const address = (fresh: boolean) => [{text: 'IP', committed: fresh}];

export const dnsLookup: FlowScenario = {
  title: 'One name, two visitors, and a change',
  objective: 'Explain who answers each question, and why a changed record is not seen at once.',
  simplified:
    'Every level has several servers, not one. The caches inside browsers and operating systems are left out, and so are lost packets.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'ana', name: 'Ana', x: 92, y: 40},
    {id: 'ben', name: 'Ben', x: 268, y: 40},
    {id: 'resolver', name: 'Resolver', x: 180, y: 166},
    {id: 'root', name: 'Root', x: 48, y: 290},
    {id: 'com', name: '.com', x: 180, y: 290},
    {id: 'owner', name: 'Owner', x: 312, y: 290},
  ],
  steps: [
    {
      title: 'Ana asks her resolver',
      text: 'Ana opens shop.example.com. Her laptop sends one question to its resolver: what is the address of this name? The resolver has just started and knows nothing yet.',
      nodes: {ana: box, ben: box, resolver: box, root: box, com: box, owner: box},
      messages: [{from: 'ana', to: 'resolver', label: 'address?'}],
    },
    {
      title: 'A root server points to .com',
      text: 'The resolver asks a root server. The root does not know the shop. It knows who runs each ending, so it answers: ask the .com servers, here is where they are.',
      messages: [{from: 'root', to: 'resolver', label: 'try .com'}],
    },
    {
      title: 'The .com servers point to the owner',
      text: 'The resolver repeats the question to a .com server. That one does not know the shop either. It knows which servers the owner of example.com has named, and points there.',
      messages: [{from: 'com', to: 'resolver', label: 'try the owner'}],
    },
    {
      title: 'The owner’s server knows the answer',
      text: 'The third server is the authority for example.com: it holds the real record. It answers 203.0.113.10, and adds that the answer may be kept for 300 seconds. That number is the time to live, or TTL.',
      messages: [{from: 'owner', to: 'resolver', label: '300 seconds'}],
    },
    {
      title: 'The resolver keeps a copy and answers Ana',
      text: 'The solid IP box shows that the resolver now holds a copy that is still valid. Ana gets her address. She asked one question; the resolver asked three.',
      nodes: {resolver: {log: address(true)}},
      messages: [{from: 'resolver', to: 'ana', label: 'answer'}],
    },
    {
      title: 'Ben gets the copy',
      text: 'Forty seconds later Ben asks the same resolver for the same name. It answers from its copy at once, and tells Ben the copy is good for another 260 seconds. No other server is involved.',
      messages: [{from: 'resolver', to: 'ben', label: '260 seconds'}],
    },
    {
      title: 'The owner changes the record',
      text: 'The shop moves to a new address and the owner updates the record. Nobody tells the resolver. Until its 300 seconds are over, it keeps giving out the old address. This is normal behavior, not a fault.',
      messages: [{from: 'resolver', to: 'ana', label: 'old address'}],
    },
    {
      title: 'The copy expires',
      text: 'The dashed box shows that the time is up. At the next question the resolver asks again. It still remembers where the owner’s servers are, so it skips the root and .com, and gets the new address.',
      nodes: {resolver: {log: address(false)}},
      messages: [{from: 'owner', to: 'resolver', label: 'new address'}],
    },
  ],
};
