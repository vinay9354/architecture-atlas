import type {FlowScenario} from './types';

/** Dashed: nobody has checked this finding. */
const unchecked = [{text: 'F-17', committed: false}];

export const caseMultiAgent: FlowScenario = {
  title: 'An invented source, and a crash in between',
  objective:
    'Explain why saved steps bring a mistake back, which check finds it, and what has to be done again afterwards.',
  simplified:
    'The first draft of the design. Two of six workers are drawn. The coordinator, the critic and the engine that saves every step are left out.',
  width: 360,
  height: 390,
  nodes: [
    {id: 'w2', name: 'Worker 2', x: 60, y: 46},
    {id: 'w5', name: 'Worker 5', x: 300, y: 46},
    {id: 'store', name: 'Findings', x: 180, y: 150},
    {id: 'writer', name: 'Writer', x: 60, y: 254},
    {id: 'check', name: 'Check', x: 300, y: 254},
    {id: 'ines', name: 'Ines', x: 180, y: 344},
  ],
  steps: [
    {
      title: '10:04: a worker finds nothing',
      text: 'Ines, an analyst, has approved the plan. Worker 2 must find out how fast the market grows. None of its sources says so. Instead of reporting that, it makes up a number and a source: “14% a year, Cold Chain Survey, page 12”. This survey does not exist.',
      nodes: {
        w2: {look: 'server', detail: 'invents'},
        w5: {look: 'server', detail: 'waiting'},
        store: {look: 'server', detail: 'open'},
        writer: {look: 'server', detail: 'waiting'},
        check: {look: 'server', detail: 'waiting'},
        ines: {look: 'client', detail: 'other work'},
      },
    },
    {
      title: '10:05: the store accepts it',
      text: 'The finding gets the number F-17. In this first draft, the store only looks at the form: a statement, a source, a page. All three are there. The dashed outline means that nobody has checked the content.',
      nodes: {w2: {detail: 'done'}, store: {log: unchecked}},
      messages: [{from: 'w2', to: 'store', label: '14% a year'}],
    },
    {
      title: '10:10: another worker builds on it',
      text: 'Worker 5 writes the forecast. It reads F-17 and calculates correctly: four years at 14% make the market 1.7 times as large. This becomes finding F-31, with the note “based on F-17”. One mistake now looks like two facts that agree.',
      nodes: {w5: {detail: 'done'}, store: {detail: '+ F-31'}},
      messages: [
        {from: 'store', to: 'w5', label: 'F-17'},
        {from: 'w5', to: 'store', label: '1.7 times'},
      ],
    },
    {
      title: '10:12: a machine fails',
      text: 'The writer has been working on the draft for a minute when its machine stops. The answer of the model was not saved yet, so this text is lost. Everything before it is safe: the plan, all 60 steps of the workers, and the findings.',
      nodes: {writer: {look: 'down', detail: undefined}},
      messages: [{from: 'store', to: 'writer', label: 'findings'}],
    },
    {
      title: '10:13: the run goes on, with its mistake',
      text: 'After a minute without a sign of life, another machine takes over. It reads the saved steps and repeats only the writer’s call, for 11 cents. No worker starts again. But F-17 comes back too. Saving protects results, true or false.',
      nodes: {writer: {look: 'server', detail: 'again'}},
      messages: [{from: 'store', to: 'writer', label: 'same findings'}],
    },
    {
      title: '10:18: the source check finds it',
      text: 'The critic liked the draft: clear, and every sentence has a source. Then a plain program looks up the saved copy of each source and searches for the quote. For F-17 there is no copy, because nobody ever opened such a page. The draft is held back.',
      nodes: {writer: {detail: 'draft 1'}, check: {detail: 'no copy'}},
      messages: [
        {from: 'writer', to: 'check', label: 'draft 1'},
        {from: 'store', to: 'check', label: 'F-17: ?'},
      ],
    },
    {
      title: '10:28: only the affected part is repeated',
      text: 'The links show what depends on F-17: F-31 and four sentences. Worker 2 searches again and now reports “not found”. Worker 5 finds no other basis for a forecast. The other four workers do nothing. F-17 and F-31 stay on record as rejected.',
      nodes: {
        w2: {detail: 'not found'},
        w5: {detail: 'no result'},
        store: {detail: '2 gaps', log: []},
        check: {detail: 'waiting'},
      },
      messages: [
        {from: 'w2', to: 'store', label: 'gap'},
        {from: 'w5', to: 'store', label: 'gap'},
      ],
    },
    {
      title: '10:32: what Ines reads',
      text: 'Twelve minutes late, the second draft arrives. Where the number stood, it says: “We found no independent figure for growth.” Above the text, Ines sees two gaps and two rejected findings, with the reason. She knows a supplier association that she can call.',
      nodes: {writer: {detail: 'draft 2'}, check: {detail: 'passed'}, ines: {detail: 'reads'}},
      messages: [
        {from: 'writer', to: 'check', label: 'draft 2'},
        {from: 'check', to: 'ines', label: 'draft, 2 gaps'},
      ],
    },
  ],
};
