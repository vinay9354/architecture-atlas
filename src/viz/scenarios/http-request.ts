import type {FlowScenario} from './types';

const box = {look: 'client' as const};

export const httpRequest: FlowScenario = {
  title: 'One page request, from Enter to answer',
  objective: 'Name every stop between the browser and the data, and say what each one adds.',
  simplified: 'One server region, no content delivery network, nothing cached in the browser, and no errors.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'browser', name: 'Browser', x: 62, y: 46},
    {id: 'resolver', name: 'DNS', x: 298, y: 46},
    {id: 'proxy', name: 'Proxy', x: 62, y: 166},
    {id: 'app', name: 'App', x: 62, y: 286},
    {id: 'data', name: 'Data', x: 298, y: 286},
  ],
  steps: [
    {
      title: 'The browser reads the address',
      text: 'You typed https://shop.example/shoes. The browser splits it up: https says how to connect, shop.example says to whom, and /shoes says what to ask for. It has no saved copy of this page, so it must fetch one.',
      nodes: {browser: box, resolver: box, proxy: box, app: box, data: box},
    },
    {
      title: 'The name becomes a number',
      text: 'Computers are reached by number, so the browser asks a resolver for the IP address of shop.example. The resolver is a server that looks names up and remembers the answers. It returns 203.0.113.10.',
      messages: [{from: 'resolver', to: 'browser', label: '203.0.113.10'}],
    },
    {
      title: 'The browser opens a connection',
      text: 'The browser contacts that address on port 443, the usual port for HTTPS. The machine that answers is a proxy, the front door of the shop. One round trip is spent on saying hello, before any page is requested.',
      messages: [{from: 'browser', to: 'proxy', label: 'connect'}],
    },
    {
      title: 'The proxy proves who it is',
      text: 'The proxy sends a certificate that ties the name shop.example to a key only the shop holds. The browser checks it, and both sides agree on secret keys. From now on nobody in between can read or change what they send.',
      messages: [{from: 'proxy', to: 'browser', label: 'certificate'}],
    },
    {
      title: 'The browser asks for the page',
      text: 'Only now does the real question travel: GET /shoes. Headers go with it, such as the host name, the languages you read, and your cookies.',
      messages: [{from: 'browser', to: 'proxy', label: 'GET /shoes'}],
    },
    {
      title: 'The proxy passes it on',
      text: 'The proxy picks a healthy copy of the application and forwards the request, usually over a connection that is already open. The browser never learns which copy it was.',
      messages: [{from: 'proxy', to: 'app', label: 'GET /shoes'}],
    },
    {
      title: 'The application collects the data',
      text: 'The application checks who you are, reads the shoes from a database or a cache, and builds the answer. This is the only step that runs code the shop wrote itself.',
      messages: [{from: 'app', to: 'data', label: 'find shoes'}],
    },
    {
      title: 'The answer travels back',
      text: 'The response returns through the proxy with a status, 200 OK, and the HTML of the page. The browser starts to draw it, and finds more files it needs. It asks for those over the connection it already has.',
      messages: [{from: 'proxy', to: 'browser', label: '200 OK + HTML'}],
    },
  ],
};
