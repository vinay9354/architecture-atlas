import type {FlowScenario} from './types';

export const caseSaas: FlowScenario = {
  title: 'A report that belongs to somebody else',
  objective: 'Explain why the filter in the database could not stop this leak, and what found it after four minutes.',
  simplified:
    'One shared cell with two of its 358 customers. The entrance and the second test customer are left out, and only one report is shown.',
  width: 360,
  height: 370,
  nodes: [
    {id: 'adler', name: 'Adler', x: 56, y: 46},
    {id: 'birke', name: 'Birke', x: 56, y: 185},
    {id: 'probe', name: 'Tester', x: 56, y: 324},
    {id: 'program', name: 'Program', x: 200, y: 185},
    {id: 'cache', name: 'Cache', x: 304, y: 60},
    {id: 'database', name: 'Database', x: 304, y: 310},
  ],
  steps: [
    {
      title: '09:01: a faster report',
      text: 'Someone switches on a new cache for reports in the cell EU-1. Its key is “report:week:14”. The customer is missing in it. The cache is empty, so nothing has happened yet.',
      nodes: {
        adler: {look: 'client'},
        birke: {look: 'client'},
        probe: {look: 'client', detail: 'every 5 min'},
        program: {look: 'server', detail: 'new flag'},
        cache: {look: 'server', detail: 'empty'},
        database: {look: 'server', detail: 'filters'},
      },
    },
    {
      title: '09:02: Adler opens the report',
      text: 'The program names the customer Adler, and the database returns only the rows of Adler. Everything is right so far. Then the program stores the finished report under the key without a customer.',
      nodes: {adler: {detail: 'own rows'}, cache: {detail: 'of Adler'}},
      messages: [
        {from: 'database', to: 'program', label: 'Adler’s rows'},
        {from: 'program', to: 'cache', label: 'week:14'},
        {from: 'program', to: 'adler', label: 'report'},
      ],
    },
    {
      title: '09:04: Birke sees foreign addresses',
      text: 'Birke opens the same report. The key is the same, so the cache answers, and the database is never asked. Its filter cannot help. Birke sees 28 visits of Adler, with names and addresses. This is the damage.',
      nodes: {birke: {detail: 'Adler’s!'}},
      messages: [
        {from: 'cache', to: 'program', label: 'of Adler'},
        {from: 'program', to: 'birke', label: 'report'},
      ],
    },
    {
      title: '09:05: the test customer raises the alarm',
      text: 'Every 5 minutes, a tester signs in as a test customer and opens every report. It knows all rows of its own. Now it gets 28 rows it has never seen. That is reason enough for an alarm.',
      nodes: {probe: {detail: 'alarm'}},
      messages: [
        {from: 'cache', to: 'program', label: 'of Adler'},
        {from: 'program', to: 'probe', label: 'foreign rows'},
      ],
    },
    {
      title: '09:05: the cell helps itself',
      text: 'The alarm empties the cache of this cell and switches it off, without waiting for a person. Reports now take 3 seconds instead of a moment, but they come from the database, and there the filter works. Birke gets the right one.',
      nodes: {cache: {detail: 'off'}, birke: {detail: 'own rows'}},
      messages: [
        {from: 'database', to: 'program', label: 'Birke’s rows'},
        {from: 'program', to: 'birke', label: 'right report'},
      ],
    },
    {
      title: '09:12: a person takes over',
      text: 'The colleague on call switches the flag off and stops all releases. No other cell had the flag. So 358 customers could have been affected, and not all 2,000.',
      nodes: {program: {detail: 'flag off'}, probe: {detail: 'all well'}},
    },
    {
      title: '09:40: the log says who saw what',
      text: 'For each report, the log holds who computed it and who received it. The report of Adler went to Adler, to the tester and to one user at Birke. No other customer received a foreign report. Nobody has to guess.',
      nodes: {program: {detail: 'log read'}},
    },
    {
      title: '11:00: two honest calls',
      text: 'Adler hears what was visible, to whom and for how long, and gets the facts for its own report to the authority. Birke is asked to delete copies and to confirm that. The new cache stays off until it checks the owner.',
      nodes: {adler: {detail: 'informed'}, birke: {detail: 'informed'}},
      messages: [
        {from: 'program', to: 'adler', label: 'what, when'},
        {from: 'program', to: 'birke', label: 'delete it'},
      ],
    },
  ],
};
