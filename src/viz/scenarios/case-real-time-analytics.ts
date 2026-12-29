import type {FlowScenario} from './types';

export const caseRealTimeAnalytics: FlowScenario = {
  title: 'The stream job is down for 40 minutes, then catches up',
  objective: 'Explain why no event is lost or counted twice, although some of them are read twice.',
  simplified:
    'Phones and the collector are left out: they keep filling the log all the time. We follow one row of the summary, and the crash is shown as one moment.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'dashboard', name: 'Dashboard', x: 60, y: 46},
    {id: 'summary', name: 'Summary', x: 300, y: 46},
    {id: 'log', name: 'Log', x: 60, y: 200},
    {id: 'job', name: 'Job', x: 300, y: 200},
  ],
  steps: [
    {
      title: '11:59:55: all is well',
      text: 'We follow one row: branch 7, minute 11:59. The job has read 14 events for it and writes “14 events”: the whole total, not “add 5”. At 11:59:40 its checkpoint saved the number 9, together with its position in the log.',
      nodes: {
        dashboard: {look: 'client', detail: 'live'},
        summary: {look: 'client', detail: '14 events'},
        log: {look: 'server', detail: '0 waiting'},
        job: {look: 'server', detail: '14 events'},
      },
      messages: [
        {from: 'log', to: 'job', label: 'events'},
        {from: 'job', to: 'summary', label: 'total is 14'},
        {from: 'summary', to: 'dashboard', label: 'new totals'},
      ],
    },
    {
      title: '12:00:00: the job stops',
      text: 'An event names a branch that does not exist. The job crashes, starts again from its checkpoint, meets the same event and crashes again. This loop never ends by itself. The log does not care, and accepts 5,000 new events a second.',
      nodes: {job: {look: 'down', detail: undefined}, dashboard: {detail: 'up to 12:00'}},
    },
    {
      title: '12:20: old, and honest about it',
      text: 'Every live tile says “Data up to 12:00”. The curves end there. They do not fall to zero, because nobody has counted a zero. In the log, 6 million events are waiting, and none is lost.',
      nodes: {log: {detail: '6 M wait'}},
      messages: [{from: 'summary', to: 'dashboard', label: 'nothing new'}],
    },
    {
      title: '12:40:00: the repaired job starts',
      text: 'The new version puts such events aside. It loads the checkpoint: 9 events for our row, and the position of 11:59:40. So it will read the last 20 seconds before the crash a second time. Behind them, 12 million events wait.',
      nodes: {log: {detail: '12 M wait'}, job: {look: 'server', detail: '9 events'}},
      messages: [{from: 'log', to: 'job', label: 'from 11:59:40'}],
    },
    {
      title: '12:40:01: a smaller total is refused',
      text: 'The job counts up from 9 and writes “11 events”. The table already has a row with 14. The row that has counted more events wins, so 14 stays. A job that adds would now count five events again, and end at 20.',
      nodes: {job: {detail: '11 events'}},
      messages: [{from: 'job', to: 'summary', label: 'total is 11'}],
    },
    {
      title: '12:40:03: the right total',
      text: 'The job has passed the place of the crash. It also found the last event of the minute, which it had not written before. Its total is 15, more than 14, and replaces the row. This is the true number.',
      nodes: {job: {detail: '15 events'}, summary: {detail: '15 events'}},
      messages: [{from: 'job', to: 'summary', label: 'total is 15'}],
    },
    {
      title: '12:42:30: eight times as fast',
      text: 'The job reads 40,000 events a second, so each second covers 8 seconds of the past. The tiles say “up to 12:20”. No partition may run more than a minute ahead of the slowest, and no alarm goes out while the data is old.',
      nodes: {log: {detail: '7 M wait'}, job: {detail: '8 × speed'}, dashboard: {detail: 'up to 12:20'}},
      messages: [
        {from: 'log', to: 'job', label: '40,000 a second'},
        {from: 'summary', to: 'dashboard', label: 'new totals'},
      ],
    },
    {
      title: '12:46: level again',
      text: 'After almost 6 minutes nothing is waiting, and the tiles are live. At night, a query counts the whole day again from the stored events. It confirms the 15, and adds only what phones sent too late.',
      nodes: {log: {detail: '0 waiting'}, job: {detail: 'live'}, dashboard: {detail: 'live'}},
    },
  ],
};
