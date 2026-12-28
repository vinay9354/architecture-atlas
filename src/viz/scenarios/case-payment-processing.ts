import type {FlowScenario} from './types';

/** Dashed: money is only reserved on the card. Solid: money is taken. */
const reserved = (text: string) => [{text, committed: false}];
const taken = (text: string) => [{text, committed: true}];

export const casePaymentProcessing: FlowScenario = {
  title: 'A late “yes”, and a customer who pays twice',
  objective: 'Explain why two approvals for one order end in one charge.',
  simplified:
    'One acquirer, no card zone, and round times. The customer’s bank is part of “Acquirer”. In reality it can take days until a reservation disappears from the customer’s banking app.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'customer', name: 'Customer', x: 60, y: 46},
    {id: 'shop', name: 'Shop', x: 300, y: 46},
    {id: 'acquirer', name: 'Acquirer', x: 60, y: 200},
    {id: 'core', name: 'Core', x: 300, y: 200},
  ],
  steps: [
    {
      title: '12:00:00: the first attempt',
      text: 'The shop asks for 30 euros for order 1042, with the key a1. The core saves the payment P1 as “sent”, and only then asks the acquirer to reserve the money. If the core crashed now, the saved row would show that a question is open.',
      nodes: {
        customer: {look: 'client'},
        shop: {look: 'client', detail: 'order 1042'},
        acquirer: {look: 'server'},
        core: {look: 'server', detail: 'P1 sent'},
      },
      messages: [
        {from: 'shop', to: 'core', label: '30 €, key a1'},
        {from: 'core', to: 'acquirer', label: 'reserve P1'},
      ],
    },
    {
      title: '12:00:08: no answer',
      text: 'After 8 seconds the core stops waiting. It does not write “declined”, because it does not know that. P1 becomes “unknown”, and the shop gets the honest answer “processing”.',
      nodes: {acquirer: {detail: 'slow'}, core: {detail: 'P1 ?'}},
      messages: [{from: 'core', to: 'shop', label: 'processing'}],
    },
    {
      title: '12:00:30: the customer pays again',
      text: 'The customer sees no confirmation, goes back and presses “Pay” once more. The shop creates a new key, b2. For the core this is a new payment, P2. The key cannot reveal the repeat, but both payments carry the order number 1042.',
      nodes: {core: {detail: 'P1 ? P2'}},
      messages: [
        {from: 'customer', to: 'shop', label: 'pay again'},
        {from: 'shop', to: 'core', label: '30 €, key b2'},
      ],
    },
    {
      title: '12:00:32: the second attempt is approved',
      text: 'This time the acquirer answers in 2 seconds. 30 euros are reserved for P2. The dashed outline means: reserved, not taken.',
      nodes: {acquirer: {log: reserved('P2')}},
      messages: [{from: 'acquirer', to: 'core', label: 'P2 approved'}],
    },
    {
      title: '12:00:33: P2 claims the order',
      text: 'Before the core takes money, it must write “order 1042 is paid by P2” into a table that accepts each order only once. That works, so it sends the capture, which takes the money. The shop hears “succeeded”.',
      nodes: {acquirer: {log: taken('P2')}, core: {detail: 'P2 wins'}},
      messages: [
        {from: 'core', to: 'acquirer', label: 'capture P2'},
        {from: 'core', to: 'shop', label: 'succeeded'},
      ],
    },
    {
      title: '12:00:45: the late “yes”',
      text: 'Now the acquirer finishes the first request and approves P1 too. The connection was closed 37 seconds ago, so the answer reaches nobody. This is the damage: 30 euros are taken and another 30 are blocked on the same card.',
      nodes: {acquirer: {detail: '+ P1'}},
    },
    {
      title: '12:02:08: the core asks, and lets go',
      text: 'Two minutes after the timeout the core asks for the state of P1 again, and hears “approved”. P1 cannot claim order 1042, because P2 has it. So the core cancels P1, and the reservation is released. No second charge ever existed.',
      nodes: {acquirer: {detail: 'P1 free'}, core: {detail: 'P1 void'}},
      messages: [{from: 'core', to: 'acquirer', label: 'cancel P1'}],
    },
    {
      title: 'The next morning: proof',
      text: 'The acquirer’s settlement file lists every payment for which money moved. It contains P2 and not P1, exactly as the core expects. If P1 were in it, the difference would show up here, and the customer would get the money back the same day.',
      nodes: {acquirer: {detail: undefined}, core: {detail: 'matched'}},
      messages: [{from: 'acquirer', to: 'core', label: 'file: only P2'}],
    },
  ],
};
