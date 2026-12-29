import type {FlowScenario} from './types';

/** Dashed: saved in one place, not confirmed. Solid: confirmed to the clinic. */
const hanging = (text: string) => [{text, committed: false}];
const confirmed = (text: string) => [{text, committed: true}];

export const caseMultiRegion: FlowScenario = {
  title: 'A region that is slow, not gone',
  objective: 'Explain why West cannot confirm a booking after North has taken over, even if West does not know it.',
  simplified:
    'Only group 1 is drawn, with one clinic and round times. The register runs in three places, and the gateways are left out.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'clinic', name: 'Clinic', x: 60, y: 46},
    {id: 'register', name: 'Register', x: 300, y: 46},
    {id: 'west', name: 'West', x: 60, y: 200},
    {id: 'north', name: 'North', x: 300, y: 200},
  ],
  steps: [
    {
      title: '08:55: a normal morning',
      text: 'The register says: West owns group 1, with the number 7. A clinic books 9:00. West saves the booking and sends it to the copy in North. Only when North has it does West answer “confirmed”.',
      nodes: {
        clinic: {look: 'client'},
        register: {look: 'server', detail: 'West, 7'},
        west: {look: 'server', detail: 'owner'},
        north: {look: 'server', detail: 'copy'},
      },
      messages: [
        {from: 'clinic', to: 'west', label: 'book 9:00'},
        {from: 'west', to: 'north', label: 'copy 9:00'},
      ],
    },
    {
      title: '09:00: West becomes slow',
      text: 'Its disks now need seconds for each save. The simple health check still says “fine”, because it saves nothing. A booking for 10:30 hangs. The dashed outline means: not confirmed. The clinic sees a timeout and does not know what happened.',
      nodes: {west: {detail: 'slow', log: hanging('10:30')}},
      messages: [{from: 'clinic', to: 'west', label: 'book 10:30'}],
    },
    {
      title: '09:06: West loses its right',
      text: 'The alarm came at 09:03, from the users’ side: most bookings fail. The person on call does not search for the cause, but gives up West. The register stops renewing its right to group 1. After 30 seconds the right has ended. We wait 5 more.',
      nodes: {register: {detail: 'no owner'}},
      messages: [{from: 'register', to: 'west', label: 'no renewal'}],
    },
    {
      title: 'North becomes the owner',
      text: 'The register writes: North owns group 1, with the number 8. North’s copy becomes the main database and accepts nothing more from West. From now on West cannot confirm any booking, whatever it believes, because each one needs North.',
      nodes: {register: {detail: 'North, 8'}, north: {detail: 'new owner'}},
      messages: [{from: 'register', to: 'north', label: 'number 8'}],
    },
    {
      title: 'Warm up first, then open',
      text: 'North has the data, but its cache knows nothing about these clinics. So it first calculates the free times of all 1,250 clinics in the group. That takes 25 seconds. Group 1 opens at 09:07, searches first and bookings right after.',
      nodes: {north: {detail: 'warms up'}},
    },
    {
      title: '09:08: the clinic tries again',
      text: 'The clinic repeats the booking for 10:30 with the same key, and now reaches North. North never received the first attempt, so 10:30 is free. It books it, once, and confirms.',
      nodes: {north: {detail: 'owner', log: confirmed('10:30')}},
      messages: [{from: 'clinic', to: 'north', label: 'same key'}],
    },
    {
      title: '09:10: West wakes up',
      text: 'West’s disks recover, and it finishes saving its own 10:30. It asks North for the confirmation, as always. North refuses: West’s number is 7, and 8 is valid. So West tells nobody “confirmed”. Only one booking counts.',
      nodes: {west: {detail: 'too late'}},
      messages: [{from: 'north', to: 'west', label: 'refused: 7 < 8'}],
    },
    {
      title: '09:13: North carries everything',
      text: 'Groups 2, 3 and 4 have followed, one every two minutes. In the afternoon West throws its unconfirmed rows away and becomes the copy. Until then North works without one. In the next days the groups return, one at a time.',
      nodes: {west: {detail: 'copy', log: []}},
      messages: [{from: 'north', to: 'west', label: 'new copy'}],
    },
  ],
};
