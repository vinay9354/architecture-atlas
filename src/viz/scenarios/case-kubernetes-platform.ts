import type {FlowScenario} from './types';

export const caseKubernetesPlatform: FlowScenario = {
  title: 'One bad rule, on its way to every cluster',
  objective:
    'Explain what stops a bad shared change half way, and why the repair is made in Git and not in the cluster.',
  simplified:
    'Four circles stand for eight clusters. Times are local to the US region. Whether a network rule stops lookups to a cache on the same machine depends on the network plugin; here it does.',
  width: 360,
  height: 345,
  nodes: [
    {id: 'git', name: 'Git', x: 180, y: 40},
    {id: 'dev', name: 'Dev', x: 60, y: 160},
    {id: 'staging', name: 'Staging', x: 300, y: 160},
    {id: 'us', name: 'Prod US', x: 60, y: 300},
    {id: 'eu', name: 'Prod EU', x: 300, y: 300},
    {id: 'oncall', name: 'On call', x: 180, y: 300},
  ],
  steps: [
    {
      title: 'Monday: a sensible change',
      text: 'Programs may send name lookups to any address, and a thief could hide stolen data in them. So a platform engineer narrows the shared network rule: lookups only to the name servers of the cluster. A colleague approves. The shared part is now version 84.',
      nodes: {
        git: {look: 'client', detail: 'v84 ready'},
        dev: {look: 'server', detail: 'v83'},
        staging: {look: 'server', detail: 'v83'},
        us: {look: 'server', detail: 'v83'},
        eu: {look: 'server', detail: 'v83'},
        oncall: {look: 'client'},
      },
    },
    {
      title: 'Monday and Tuesday: the test clusters are green',
      text: 'The development cluster takes version 84 on Monday, the staging clusters on Tuesday. All tests pass. Nobody thinks of one difference: in production, a small cache on each machine answers the lookups. The test clusters have no such cache.',
      nodes: {dev: {detail: 'v84 ok'}, staging: {detail: 'v84 ok'}},
      messages: [
        {from: 'git', to: 'dev', label: 'v84'},
        {from: 'git', to: 'staging', label: 'v84'},
      ],
    },
    {
      title: 'Wednesday, 10:01: names stop working',
      text: 'The first production region applies version 84. The cache uses the address of its machine, so the new rule does not recognize it as a name server. Programs cannot look up names any more. Some open connections live on, so the errors rise slowly.',
      nodes: {us: {detail: 'no names'}},
      messages: [{from: 'git', to: 'us', label: 'v84'}],
    },
    {
      title: '10:03: a small test program notices',
      text: 'The agent reports “in sync”, and that is true: the cluster has what Git asks for. But in each cluster a test program looks up a name every minute, as real programs do. It has now failed twice, and it calls the engineer on duty.',
      nodes: {oncall: {detail: 'alarm'}},
      messages: [{from: 'us', to: 'oncall', label: 'failed'}],
    },
    {
      title: '10:03: the way to Europe is closed',
      text: 'The same alarm blocks version 84 for all clusters that do not have it yet. Europe was planned for Thursday and stays on version 83. Its 1,400 clinics notice nothing. The order of the clusters has just saved more than half of the customers.',
      nodes: {git: {detail: 'v84 locked'}, eu: {detail: 'v83 safe'}},
    },
    {
      title: '10:08: back, in Git',
      text: 'The engineer asks what changed last. Git answers: version 84, seven minutes ago. She does not repair the rule in the cluster, because the agent would restore the bad one within seconds. She proposes version 83 for the US, and a colleague approves.',
      nodes: {git: {detail: 'US: v83'}, oncall: {detail: 'reverts'}},
      messages: [{from: 'oncall', to: 'git', label: 'back to v83'}],
    },
    {
      title: '10:10: names work again',
      text: 'The agent has applied the old rule, and the test program succeeds. Programs recover without a restart. For 9 minutes, 1,000 clinics could hardly book: about 1,080 appointments failed or had to be made later.',
      nodes: {us: {detail: 'v83 ok'}, oncall: {detail: 'all clear'}},
      messages: [{from: 'git', to: 'us', label: 'v83'}],
    },
    {
      title: 'The next week: version 85',
      text: 'The staging clusters get the same cache as production, and there version 84 now fails as it should. Version 85 allows the cache as well. It starts again in the development cluster and takes the same four steps, one each day.',
      nodes: {
        git: {detail: 'v85 ready'},
        dev: {detail: 'v85 ok'},
        staging: {detail: 'v85 next'},
        oncall: {detail: undefined},
      },
      messages: [{from: 'git', to: 'dev', label: 'v85'}],
    },
  ],
};
