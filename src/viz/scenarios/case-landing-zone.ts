import type {FlowScenario} from './types';

export const caseLandingZone: FlowScenario = {
  title: 'A published key, and how far it opens the company',
  objective: 'Say which wall stops which attempt, what still goes wrong, and in which order the account is contained.',
  simplified:
    'One stranger, one account and round times. “Rules” are the preventive guardrails, “Hub” is the central network with its firewall. The log archive is not drawn; every call lands there.',
  width: 360,
  height: 300,
  nodes: [
    {id: 'stranger', name: 'Stranger', x: 56, y: 46},
    {id: 'rules', name: 'Rules', x: 304, y: 46},
    {id: 'account', name: 'Account', x: 108, y: 150},
    {id: 'oncall', name: 'On call', x: 56, y: 254},
    {id: 'hub', name: 'Hub', x: 304, y: 254},
  ],
  steps: [
    {
      title: '14:02: a stranger tries the key',
      text: 'At 13:20 a developer pasted a configuration file into a public page. It held the key of the scanner program in the account motor-claims-test. The stranger calls the cloud provider directly over the internet. The central firewall never sees this call.',
      nodes: {
        stranger: {look: 'client', detail: 'has key'},
        rules: {look: 'server', detail: 'ready'},
        account: {look: 'server', detail: 'test'},
        oncall: {look: 'client', detail: 'no alarm'},
        hub: {look: 'server', detail: 'quiet'},
      },
      messages: [{from: 'stranger', to: 'account', label: 'who am I?'}],
    },
    {
      title: '14:04: expensive machines are refused',
      text: 'The stranger wants large machines, in every region of the world. Two preventive rules answer: only two regions are allowed, and test accounts get no large machines. The rights of the key do not matter, because the rules stand above them.',
      nodes: {rules: {detail: 'refuses'}},
      messages: [{from: 'stranger', to: 'rules', label: '100 machines'}],
    },
    {
      title: '14:06: no way to stay, no way next door',
      text: 'Creating a second login is refused, and so is stopping the recording. Then the stranger tries to switch into other accounts. No role there trusts this key. The wall between accounts needs no rule: nothing was ever opened.',
      messages: [{from: 'stranger', to: 'rules', label: 'new login'}],
    },
    {
      title: '14:08: this part works',
      text: 'The key may start small machines and read the storage of its own account. So eight machines start, and the stranger copies test documents. This is the damage. No guardrail stops it, because the scanner program was given these rights.',
      nodes: {account: {detail: '8 new'}, stranger: {detail: 'copies'}},
      messages: [{from: 'account', to: 'stranger', label: 'documents'}],
    },
    {
      title: '14:10: the machines cannot get out',
      text: 'Now the network counts, because these machines stand inside it. They call an address on the internet that is not on the list, and the firewall drops it. They look for production, and the hub has no route from test to production.',
      nodes: {hub: {detail: 'drops'}},
      messages: [{from: 'account', to: 'hub', label: 'call home'}],
    },
    {
      title: '14:12: the refusals raise the alarm',
      text: 'One identity was refused 30 times within minutes. Honest programs do not behave like that. The records arrive in the log account about five minutes after each call, and the person on call is paged. The stranger cannot delete them.',
      nodes: {oncall: {detail: 'paged'}},
      messages: [{from: 'rules', to: 'oncall', label: '30 refusals'}],
    },
    {
      title: '14:20 to 14:24: containment',
      text: 'First the key is switched off, not deleted. Then the whole account moves into the quarantine group. Its rule refuses everything except the role of the security team. That also stops temporary logins which the stranger may have made from the key.',
      nodes: {account: {detail: 'closed'}, stranger: {detail: 'locked out'}},
      messages: [{from: 'oncall', to: 'account', label: 'quarantine'}],
    },
    {
      title: 'Until 17:30: evidence, then a clean start',
      text: 'The security team copies the disks of the eight machines, deletes the machines and reads the records. The team’s test system is built again from code. The exception that allowed the key ends today, and not in March.',
      nodes: {
        account: {detail: 'rebuilt'},
        oncall: {detail: 'reviews'},
        rules: {detail: 'stricter'},
        hub: {detail: 'quiet'},
      },
      messages: [{from: 'oncall', to: 'account', label: 'rebuild'}],
    },
  ],
};
