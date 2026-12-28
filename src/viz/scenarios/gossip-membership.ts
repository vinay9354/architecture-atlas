import type {FlowScenario} from './types';

const says = (text: string, settled = true) => [{text, committed: settled}];

export const gossipMembership: FlowScenario = {
  title: 'Is B gone, or can A just not hear it?',
  objective: 'Explain why a server asks others for help before it declares a member dead, and how the news spreads.',
  simplified:
    'Four servers and one failure. In a real group every server checks others at the same time, and the news travels inside the normal checks.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'a', name: 'A', x: 150, y: 36},
    {id: 'c', name: 'C', x: 48, y: 165},
    {id: 'd', name: 'D', x: 252, y: 165},
    {id: 'b', name: 'B', x: 150, y: 290},
  ],
  steps: [
    {
      title: 'Each server checks one other server',
      text: 'Every server keeps a list of members. In each round it picks one of them at random and asks: are you there? This is a ping. A picks B. The small boxes show what each server believes about B: it is up.',
      nodes: {
        a: {look: 'server', log: says('B up')},
        c: {look: 'server', log: says('B up')},
        d: {look: 'server', log: says('B up')},
        b: {look: 'server'},
      },
      messages: [{from: 'a', to: 'b', label: 'ping'}],
    },
    {
      title: 'No answer comes',
      text: 'You can see that B has crashed. A cannot. From where A stands, B may be dead, B may be slow, or only the path between A and B may be broken. So A does not decide yet.',
      nodes: {b: {look: 'down'}},
    },
    {
      title: 'A asks two others to try',
      text: 'A picks C and D at random and asks each of them to ping B. They use other network paths. If only the path from A to B was broken, one of them will reach B and pass the answer back.',
      messages: [
        {from: 'a', to: 'c', label: 'try B'},
        {from: 'a', to: 'd', label: 'try B'},
      ],
    },
    {
      title: 'C and D get no answer either',
      text: 'Both ping B and hear nothing. Three servers on three paths have now failed to reach it. That is much stronger evidence than one missing answer, but it is still not proof.',
      messages: [
        {from: 'c', to: 'b', label: 'ping'},
        {from: 'd', to: 'b', label: 'ping'},
      ],
    },
    {
      title: 'A suspects B and says so',
      text: 'A marks B as suspected, shown by the dashed box. It adds the news to the next messages that it sends anyway. The others pass it on in the same way, like a rumor. Nobody has to tell everyone.',
      nodes: {a: {log: says('B ?', false)}, c: {log: says('B ?', false)}, d: {log: says('B ?', false)}},
      messages: [
        {from: 'a', to: 'c', label: 'B suspected'},
        {from: 'a', to: 'd', label: 'B suspected'},
      ],
    },
    {
      title: 'B has time to object',
      text: 'If B were only slow, it would hear the rumor about itself and answer: I am alive. That message has a higher number than the suspicion, so it wins, and everyone marks B as up again. Here B stays silent.',
    },
    {
      title: 'The time is over, and B is removed',
      text: 'After a fixed waiting time, B is declared dead, and this news spreads like the suspicion did. All servers take B off their lists and stop sending it work. If B comes back, it has to join again.',
      nodes: {a: {log: says('B out')}, c: {log: says('B out')}, d: {log: says('B out')}},
      messages: [
        {from: 'a', to: 'c', label: 'B is dead'},
        {from: 'a', to: 'd', label: 'B is dead'},
      ],
    },
  ],
};
