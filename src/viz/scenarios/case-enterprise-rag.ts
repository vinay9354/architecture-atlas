import type {FlowScenario} from './types';

export const caseEnterpriseRag: FlowScenario = {
  title: 'Vera leaves a case, and the index does not hear of it',
  objective: 'Say how long an old copy of a right can do harm, and which check ends it.',
  simplified:
    'Steps 1 to 7 show the first draft of the design, step 8 the finished one. Only one source and one person are drawn. “Source” is the document system.',
  width: 360,
  height: 310,
  nodes: [
    {id: 'vera', name: 'Vera', x: 60, y: 42},
    {id: 'source', name: 'Source', x: 300, y: 42},
    {id: 'assistant', name: 'Assistant', x: 160, y: 152},
    {id: 'job', name: 'Copy job', x: 300, y: 152},
    {id: 'risk', name: 'Risk team', x: 60, y: 264},
    {id: 'index', name: 'Index', x: 300, y: 264},
  ],
  steps: [
    {
      title: '10:02: Vera is taken off matter 1042',
      text: 'The firm accepts a new client, an opponent in matter 1042. Vera will work for this client, so she may learn nothing more about 1042. The document system closes the matter to her at once.',
      nodes: {
        vera: {look: 'client', detail: 'off 1042'},
        source: {look: 'server', detail: 'closed'},
        assistant: {look: 'server', detail: 'ready'},
        job: {look: 'server', detail: 'restarts'},
        risk: {look: 'client', detail: 'informed'},
        index: {look: 'server', detail: 'Vera: yes'},
      },
    },
    {
      title: '10:02: the message is lost',
      text: 'The document system reports the change once. At this moment, the copy job is restarting. Nobody receives the message, and nobody knows that it existed. In the index, 36,000 passages of matter 1042 still carry Vera’s name.',
      messages: [{from: 'source', to: 'job', label: 'lost'}],
    },
    {
      title: '10:20: she asks an ordinary question',
      text: '“Which liability caps did we agree last year?” She does not think of 1042. The filter works exactly as it was built: it finds passages with her name on them. Three of the twelve best come from 1042.',
      nodes: {vera: {detail: 'asks'}, job: {detail: 'running'}, assistant: {detail: 'searches'}},
      messages: [{from: 'index', to: 'assistant', label: '12 passages'}],
    },
    {
      title: '10:20: a good answer that she must not see',
      text: 'The assistant quotes a draft that was saved in 1042 at 10:11, after Vera had left. Every sentence has a correct source. The answer is also stored for 24 hours, in case she asks again.',
      nodes: {vera: {detail: 'reads'}, assistant: {detail: 'stored'}},
      messages: [{from: 'assistant', to: 'vera', label: 'answer'}],
    },
    {
      title: '10:21: the source says no',
      text: 'Vera clicks on the source, and the document system refuses. Two systems now disagree about the same person and the same document. This is the best alarm the design could have, and nobody has connected it.',
      nodes: {vera: {detail: 'refused'}, source: {detail: 'refuses'}},
      messages: [{from: 'vera', to: 'source', label: 'open 1042'}],
    },
    {
      title: '02:25: the nightly comparison repairs the index',
      text: 'At night, the job compares all rights with the source. It finds the difference and takes Vera’s name off the 36,000 passages. The index was wrong for 16 hours and 23 minutes. The stored answer is still there.',
      nodes: {
        vera: {detail: 'asleep'},
        source: {detail: 'closed'},
        job: {detail: 'compares'},
        index: {detail: 'Vera: no'},
      },
      messages: [
        {from: 'source', to: 'job', label: 'all rights'},
        {from: 'job', to: 'index', label: 'correction'},
      ],
    },
    {
      title: '08:30: who saw what?',
      text: 'The log holds the numbers of the passages behind each answer. One search shows the damage: one person, one answer, three passages. The risk team informs the lawyers in charge, and the stored answer is deleted.',
      nodes: {vera: {detail: 'is told'}, assistant: {detail: 'cleaned'}, risk: {detail: '1 answer'}},
      messages: [{from: 'assistant', to: 'risk', label: 'from the log'}],
    },
    {
      title: 'The same question in the finished design',
      text: 'The message is lost again, so the copied rights are wrong again. But before a model reads anything, the assistant asks the document system. It refuses the passages from 1042. Vera gets an answer from the rest, and the refusal repairs the copy.',
      nodes: {
        vera: {detail: 'reads'},
        source: {detail: 'refuses'},
        assistant: {detail: 'asks'},
        job: {detail: 'repairs'},
        risk: {detail: '0 answers'},
        index: {detail: 'old copy'},
      },
      messages: [
        {from: 'source', to: 'assistant', label: '1042: no'},
        {from: 'assistant', to: 'vera', label: 'answer'},
      ],
    },
  ],
};
