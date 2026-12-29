import type {FlowScenario} from './types';

export const caseNotification: FlowScenario = {
  title: 'A campaign, a slow provider, and a login code',
  objective: 'Explain why the codes arrive in seconds although the campaign stands still.',
  simplified:
    'Only text messages, with an invented failure. Push and email go on as usual. Order texts and the small daily share of provider B are left out, and so are the phone networks.',
  width: 360,
  height: 335,
  nodes: [
    {id: 'codes', name: 'Code lane', x: 80, y: 46},
    {id: 'bulk', name: 'Bulk lane', x: 280, y: 46},
    {id: 'b', name: 'Text B', x: 80, y: 185},
    {id: 'a', name: 'Text A', x: 280, y: 185},
    {id: 'phones', name: 'Phones', x: 180, y: 288},
  ],
  steps: [
    {
      title: '17:05: the campaign starts',
      text: '200,000 offers by text wait in the bulk lane. It hands 50 per second to provider A, which allows 150 for everything. The other 100 stay free, although nobody needs them yet. At this speed, the offers take 67 minutes.',
      nodes: {
        codes: {look: 'client', detail: '9 per s'},
        bulk: {look: 'client', detail: '200,000'},
        a: {look: 'server', detail: 'fast'},
        b: {look: 'server', detail: 'ready'},
        phones: {look: 'client'},
      },
      messages: [
        {from: 'bulk', to: 'a', label: '50 per s'},
        {from: 'a', to: 'phones', label: 'offers'},
      ],
    },
    {
      title: '17:20: the campaign creates logins',
      text: 'People open the app, and many must log in. Instead of 9 codes per second, there are now 26. They have their own lane and their own sender name at A, so they pass the offers. A code is on the phone after about 3 seconds.',
      nodes: {codes: {detail: '26 per s'}, bulk: {detail: '155,000'}},
      messages: [
        {from: 'codes', to: 'a', label: '26 per s'},
        {from: 'a', to: 'phones', label: 'codes first'},
      ],
    },
    {
      title: '17:25:00: provider A becomes slow',
      text: 'A needs 8 seconds for an answer instead of 0.3. The bulk lane soon has all its 40 connections in waiting calls, and nearly stops. It cannot take more. The code lane has its own 100. At this moment, Julia asks for a code.',
      nodes: {a: {detail: 'slow'}, bulk: {detail: '140,000'}},
      messages: [
        {from: 'codes', to: 'a', label: 'Julia'},
        {from: 'bulk', to: 'a', label: 'stuck'},
      ],
    },
    {
      title: '17:25:02: Julia’s code takes the other way',
      text: 'After 2 seconds without an answer, the sender stops waiting. Perhaps A has the text, perhaps not. For a code, two are better than none, so the same code goes to provider B. Julia has it about 5 seconds after she asked.',
      nodes: {codes: {detail: 'no answer'}},
      messages: [
        {from: 'codes', to: 'b', label: 'Julia'},
        {from: 'b', to: 'phones', label: 'her code'},
      ],
    },
    {
      title: '17:25:03: all codes go to B, all offers wait',
      text: '10 of the last 50 calls had no answer. From now on, codes go to B at once, without losing 2 seconds at A. The offers pause. They do not move to B, because its limit of 100 per second belongs to the codes and orders.',
      nodes: {codes: {detail: 'via B'}, bulk: {detail: 'paused'}, b: {detail: '26 per s'}},
      messages: [
        {from: 'codes', to: 'b', label: '26 per s'},
        {from: 'b', to: 'phones', label: 'codes'},
      ],
    },
    {
      title: '17:25:11: the late text',
      text: 'A had Julia’s first text after all, and delivers it now. She gets a second message with the same code. That is a little strange, but harmless. With a new code for each try, she would now see one that does not work.',
      messages: [{from: 'a', to: 'phones', label: 'same code'}],
    },
    {
      title: '18:05: A is fast again',
      text: 'Every 10 seconds, one code tries A first. The test is safe, because after 2 seconds the code would go to B anyway. After ten good answers in a row, A gets the codes back, and then the offers may go on.',
      nodes: {a: {detail: 'fast'}, codes: {detail: 'testing A'}},
      messages: [
        {from: 'codes', to: 'a', label: 'one test'},
        {from: 'codes', to: 'b', label: 'the rest'},
      ],
    },
    {
      title: '18:07 to 18:54: the rest of the offers',
      text: '140,000 offers are left. At 50 per second, they take 47 minutes. The last one leaves at 18:54, 42 minutes later than planned and well before quiet hours begin at 21:00. Whoever has said no in the meantime gets nothing.',
      nodes: {codes: {detail: 'via A'}, bulk: {detail: '140,000'}, b: {detail: 'ready'}},
      messages: [
        {from: 'bulk', to: 'a', label: '50 per s'},
        {from: 'a', to: 'phones', label: 'offers'},
      ],
    },
  ],
};
