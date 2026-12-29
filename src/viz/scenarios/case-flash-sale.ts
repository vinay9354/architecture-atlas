import type {FlowScenario} from './types';

export const caseFlashSale: FlowScenario = {
  title: 'A “yes” for a jacket that is gone',
  objective: 'Explain why Ana does not pay, although her bank said yes.',
  simplified:
    'One size, two customers, and the first version of the design, in which a hold always ends after 8 minutes. The bank is part of “Payment”. The thousands of other customers are only visible as a waiting line.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'ana', name: 'Ana', x: 56, y: 46},
    {id: 'ben', name: 'Ben', x: 56, y: 236},
    {id: 'shop', name: 'Shop', x: 180, y: 141},
    {id: 'stock', name: 'Size M', x: 304, y: 46},
    {id: 'payment', name: 'Payment', x: 304, y: 236},
  ],
  steps: [
    {
      title: '10:03:00: Ana gets the last jacket',
      text: 'Ana presses “Buy now”. One transaction saves her hold and lowers the number of free jackets in size M from 1 to 0. The jacket is hers until 10:11. Everything is as planned.',
      nodes: {
        ana: {look: 'client', detail: 'has a hold'},
        ben: {look: 'client', detail: 'waits'},
        shop: {look: 'server'},
        stock: {look: 'server', detail: '0 free'},
        payment: {look: 'server', detail: '10 s'},
      },
      messages: [
        {from: 'ana', to: 'shop', label: 'buy M'},
        {from: 'shop', to: 'stock', label: 'take 1'},
      ],
    },
    {
      title: '10:06:45: she pays, and gets in line',
      text: 'Since 10:02 the payment provider needs 10 seconds for an answer instead of 0.8. The shop may have 60 calls open, so only 6 payments per second get through. More than 2,000 are in line before Ana. She sees “your payment is waiting”.',
      nodes: {ana: {detail: 'in line'}, shop: {detail: '2,400'}},
      messages: [{from: 'ana', to: 'shop', label: 'pay'}],
    },
    {
      title: '10:11:00: the hold ends',
      text: 'The 8 minutes are over. The job that looks for old holds marks the one of Ana as expired and puts the jacket back. This is the damage: her payment is still in line, and nobody can stop it from the outside.',
      nodes: {ana: {detail: 'hold over'}, stock: {detail: '1 free'}},
      messages: [{from: 'shop', to: 'stock', label: 'give back 1'}],
    },
    {
      title: '10:11:20: Ben gets the jacket',
      text: 'A jacket is free, so the waiting room lets somebody in. Ben presses “Buy now” and gets a hold of his own. For the database this is a normal sale, and it is right: at this moment nobody else owns the jacket.',
      nodes: {ben: {detail: 'has a hold'}, stock: {detail: '0 free'}},
      messages: [
        {from: 'ben', to: 'shop', label: 'buy M'},
        {from: 'shop', to: 'stock', label: 'take 1'},
      ],
    },
    {
      title: '10:13:40: the bank says yes to Ana',
      text: 'Her payment has reached the front, and 10 seconds later it is approved. But “approved” means that 240 euros are reserved on her card. No money has moved. The shop never asks for more than that during the sale.',
      nodes: {payment: {detail: 'reserved'}},
      messages: [{from: 'payment', to: 'shop', label: 'yes for Ana'}],
    },
    {
      title: '10:13:40: the hold decides',
      text: 'The shop now tries to change the hold of Ana from “paying” to “sold”. It is already “expired”, so no row changes, and there is no order. The shop looks for another jacket in size M and finds none.',
      nodes: {shop: {detail: 'no order'}},
      messages: [{from: 'shop', to: 'stock', label: 'one more M?'}],
    },
    {
      title: '10:13:41: the money is released',
      text: 'The shop cancels the reservation, and repeats this until the provider confirms it. Ana reads: “Sold out while your payment was waiting. You pay nothing.” She is disappointed, but she has not paid for a jacket that Ben will wear.',
      nodes: {ana: {detail: 'pays 0 €'}, shop: {detail: undefined}, payment: {detail: 'released'}},
      messages: [
        {from: 'shop', to: 'payment', label: 'cancel'},
        {from: 'shop', to: 'ana', label: 'sold out'},
      ],
    },
  ],
};
