import type {FlowScenario} from './types';

const box = {look: 'client' as const};
const note = (kept: boolean) => [{text: '61001', committed: kept}];

export const packetJourney: FlowScenario = {
  title: 'Two packets leave the same machine',
  objective: 'Say at each device who decides the next step, what it looks at, and what it changes in the packet.',
  simplified:
    'Switches are left out, and the many routers of the internet are drawn as one. Real connections begin with a handshake before any request.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'machine', name: 'Machine', x: 92, y: 40},
    {id: 'nat', name: 'NAT', x: 268, y: 40},
    {id: 'router', name: 'Router', x: 180, y: 166},
    {id: 'internet', name: 'Internet', x: 312, y: 166},
    {id: 'server', name: 'Server', x: 48, y: 290},
    {id: 'firewall', name: 'Firewall', x: 180, y: 290},
    {id: 'shop', name: 'Shop', x: 312, y: 290},
  ],
  steps: [
    {
      title: 'The machine sees that the shop is not a neighbor',
      text: 'Machine 10.0.16.7 wants to reach a shop at 203.0.113.10. That address is outside its own subnet, so it sends the packet to its router. The packet names the shop as destination, not the router.',
      nodes: {machine: box, nat: box, router: box, internet: box, server: box, firewall: box, shop: box},
      messages: [{from: 'machine', to: 'router', label: 'to the shop'}],
    },
    {
      title: 'The router finds the most specific route',
      text: 'The router compares the destination with its table. Only the last line, 0.0.0.0/0, matches, and it points to the NAT gateway. The router lowers the hop counter by one and passes the packet on.',
      messages: [{from: 'router', to: 'nat', label: 'default route'}],
    },
    {
      title: 'NAT writes its own address on the packet',
      text: 'A private address leads nowhere on the internet. NAT replaces the sender with its public address and port 61001, and notes which machine that port stands for. The solid box is that note.',
      nodes: {nat: {log: note(true)}},
      messages: [{from: 'nat', to: 'internet', label: 'new sender'}],
    },
    {
      title: 'Router after router, until the shop',
      text: 'Each router on the way looks only at the destination and picks the next one. None of them knows the whole path. The shop sees a packet from the NAT address. It never learns 10.0.16.7.',
      messages: [{from: 'internet', to: 'shop', label: 'next hop'}],
    },
    {
      title: 'The reply comes back to NAT',
      text: 'The shop answers to the public address and port 61001. The way back is decided separately, hop by hop, and may use other routers than the way there.',
      messages: [
        {from: 'shop', to: 'internet', label: 'reply'},
        {from: 'internet', to: 'nat', label: 'to 61001'},
      ],
    },
    {
      title: 'The note turns the port into a machine',
      text: 'NAT looks up port 61001 in its notes, writes 10.0.16.7 back as the destination, and the router delivers the packet. Without a note there is no way in: a stranger cannot start a connection from outside.',
      messages: [
        {from: 'nat', to: 'router', label: 'to 10.0.16.7'},
        {from: 'router', to: 'machine', label: 'deliver'},
      ],
    },
    {
      title: 'A packet to a server inside takes another way',
      text: 'Now the machine contacts 10.0.33.9. Two lines match in the router: 10.0.0.0/16 and 10.0.32.0/22. The more specific /22 wins, and it points to the firewall. NAT is not involved.',
      nodes: {nat: {log: note(false)}},
      messages: [
        {from: 'machine', to: 'router', label: 'to 10.0.33.9'},
        {from: 'router', to: 'firewall', label: '/22 wins'},
      ],
    },
    {
      title: 'The firewall drops it',
      text: 'The route is right, but no rule allows port 5432 from this subnet. The firewall drops the packet and says nothing. The machine sees only a timeout, which looks the same as a missing route. So check both.',
      nodes: {firewall: {detail: 'drops it'}},
    },
    {
      title: 'With a rule, it arrives',
      text: 'After a rule is added, the packet passes. The firewall remembers the connection and lets the reply through. If the reply took a way around the firewall, a firewall on that way would not know it and would drop it.',
      nodes: {firewall: {detail: 'allows it'}},
      messages: [{from: 'firewall', to: 'server', label: 'pass'}],
    },
  ],
};
