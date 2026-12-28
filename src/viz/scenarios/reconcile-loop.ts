import type {FlowScenario} from './types';

const copy = (detail: string) => ({look: 'client' as const, detail});

export const reconcileLoop: FlowScenario = {
  title: 'One controller keeps three copies running',
  objective: 'Explain why a controller recovers from a deleted pod, and even from messages it never received.',
  simplified:
    'One controller and one number. The scheduler and the software on each machine, which really start the pods, are not drawn.',
  width: 360,
  height: 320,
  nodes: [
    {id: 'you', name: 'You', x: 60, y: 46},
    {id: 'controller', name: 'Controller', x: 300, y: 46},
    {id: 'api', name: 'API', x: 180, y: 160},
    {id: 'c1', name: 'Copy 1', x: 60, y: 280},
    {id: 'c2', name: 'Copy 2', x: 180, y: 280},
    {id: 'c3', name: 'Copy 3', x: 300, y: 280},
  ],
  steps: [
    {
      title: 'You say what you want',
      text: 'You ask Kubernetes for three copies of a service. The API server stores this wish. Nothing runs yet, and you did not say how to start anything.',
      nodes: {
        you: {look: 'client'},
        controller: {look: 'server', detail: 'waiting'},
        api: {look: 'server', detail: 'want 3'},
        c1: copy('missing'),
        c2: copy('missing'),
        c3: copy('missing'),
      },
      messages: [{from: 'you', to: 'api', label: 'want 3'}],
    },
    {
      title: 'The controller compares',
      text: 'The controller watches the API server, so it hears about the change. It counts the copies that exist. You want three and there are none, so three are missing.',
      nodes: {controller: {detail: 'sees 0'}},
      messages: [{from: 'api', to: 'controller', label: 'changed'}],
    },
    {
      title: 'It asks for what is missing',
      text: 'The controller creates three pods in the API server. It does not start them itself. Other parts of Kubernetes see the new pods, choose machines for them and start them.',
      nodes: {c1: copy('running'), c2: copy('running'), c3: copy('running')},
      messages: [{from: 'controller', to: 'api', label: 'create 3'}],
    },
    {
      title: 'Wish and reality match',
      text: 'The controller looks again and counts three. It writes that number into the status, where you can read it, and changes nothing else. It does not stop. It keeps watching.',
      nodes: {controller: {detail: 'sees 3'}},
      messages: [{from: 'controller', to: 'api', label: 'status: 3'}],
    },
    {
      title: 'Somebody deletes a copy',
      text: 'A colleague deletes the second pod by mistake. The controller hears that something changed, and counts again. It sees two copies, and you still want three.',
      nodes: {c2: copy('deleted'), controller: {detail: 'sees 2'}},
      messages: [{from: 'api', to: 'controller', label: 'changed'}],
    },
    {
      title: 'The same loop repairs it',
      text: 'One copy is missing, so the controller creates one. There is no special code for "a pod was deleted". Starting up and repairing are the same action: make reality match the wish.',
      nodes: {c2: copy('new pod'), controller: {detail: 'sees 3'}},
      messages: [{from: 'controller', to: 'api', label: 'create 1'}],
    },
    {
      title: 'The controller misses a change',
      text: 'Now the controller crashes. While it is away, you lower the number to two. The three copies keep running, because they do not need the controller. But nobody acts on your new wish.',
      nodes: {controller: {look: 'down', detail: ''}, api: {detail: 'want 2'}},
      messages: [{from: 'you', to: 'api', label: 'want 2'}],
    },
    {
      title: 'It catches up without a history',
      text: 'The controller restarts and reads the present state: you want two and there are three. It deletes one, here the newest. It never needed the message that it missed, because it compares states and does not replay events.',
      nodes: {controller: {look: 'server', detail: 'sees 3'}, c2: copy('deleted')},
      messages: [{from: 'controller', to: 'api', label: 'delete 1'}],
    },
  ],
};
