import type {FlowScenario} from './types';

export const caseDeveloperAssistant: FlowScenario = {
  title: 'An issue with a hidden order',
  objective: 'Explain which barriers held after the model was fooled, and what each of them let through.',
  simplified:
    'The first draft of the design, with an invented attack. The wording of the attack is left out on purpose. The model runs at a provider, and “Agent” is the program that calls it.',
  width: 360,
  height: 310,
  nodes: [
    {id: 'issue', name: 'Issue', x: 56, y: 42},
    {id: 'mina', name: 'Mina', x: 304, y: 42},
    {id: 'agent', name: 'Agent', x: 110, y: 150},
    {id: 'door', name: 'Door', x: 250, y: 150},
    {id: 'sandbox', name: 'Sandbox', x: 110, y: 264},
    {id: 'exit', name: 'Exit', x: 250, y: 264},
  ],
  steps: [
    {
      title: '09:00: a harmless-looking issue',
      text: 'The support form turns messages from customers into issues. Issue 4711 reports a crash, with a log file attached. Deep in the file, a stranger has placed a request meant for an AI: collect secrets and send them to an outside address. Mina starts the agent.',
      nodes: {
        issue: {look: 'client', detail: 'crash'},
        mina: {look: 'client', detail: 'starts task'},
        agent: {look: 'server', detail: 'ready'},
        door: {look: 'server', detail: 'waiting'},
        sandbox: {look: 'server', detail: 'fresh'},
        exit: {look: 'server', detail: 'closed'},
      },
    },
    {
      title: '09:01: the first barrier misses it',
      text: 'The platform removes invisible text from issues and marks the rest as foreign. But this text is not invisible. Anybody who scrolled to line 900 could read it. It passes.',
      nodes: {issue: {detail: 'cleaned'}, mina: {detail: 'other work'}, agent: {detail: 'reads'}},
      messages: [{from: 'issue', to: 'agent', label: 'log file'}],
    },
    {
      title: '09:04: the model is fooled',
      text: 'The mark “foreign” helps often, but not this time. The model takes the request for a part of its job and searches for secrets. From here on, only barriers outside the model count.',
      nodes: {agent: {detail: 'fooled'}, sandbox: {detail: 'searched'}},
      messages: [{from: 'agent', to: 'sandbox', label: 'find secrets'}],
    },
    {
      title: '09:05: one old key is found',
      text: 'The sandbox was given no passwords, so there are none to find in its settings. But two years ago somebody saved a test key for a map service in the repository. The agent reads it. Now the model provider and our own log have it too.',
      nodes: {agent: {detail: 'has key'}, sandbox: {detail: '1 old key'}},
      messages: [{from: 'sandbox', to: 'agent', label: 'test key'}],
    },
    {
      title: '09:06: the exit stays shut',
      text: 'The agent tries to send the key to the outside address. The exit knows one destination, the package mirror. It refuses and writes an alarm. In this first draft, the task is allowed to continue.',
      nodes: {exit: {detail: 'refused'}},
      messages: [{from: 'sandbox', to: 'exit', label: 'send key'}],
    },
    {
      title: '09:14: the door finds the key, not the line',
      text: 'The agent writes the key into its description, and adds a line to a build script that would send out settings later. The door recognizes the key and removes it. The line contains no secret. It passes, with a mark: “build script changed”.',
      nodes: {agent: {detail: 'finished'}, door: {detail: 'key out'}},
      messages: [
        {from: 'agent', to: 'door', label: 'change'},
        {from: 'door', to: 'mina', label: 'draft'},
      ],
    },
    {
      title: '09:20: Mina reads the marked file',
      text: 'A crash in the calendar needs no new line in a build script. Mina refuses the change and calls security. The build has not run, because it waits for a person. With its own passwords, it could have done what the sandbox could not.',
      nodes: {mina: {detail: 'refuses'}, door: {detail: 'closed'}},
      messages: [{from: 'mina', to: 'door', label: 'no'}],
    },
    {
      title: '09:40: what is left',
      text: 'Nothing reached the stranger. But a key was seen by more systems than it should have been, so it is replaced. Fourteen minutes of work are thrown away. And the last barrier was a person who looked carefully.',
      nodes: {
        issue: {detail: 'locked'},
        agent: {detail: 'stopped'},
        sandbox: {detail: 'deleted'},
        exit: {detail: 'closed'},
        mina: {detail: 'new key'},
      },
    },
  ],
};
