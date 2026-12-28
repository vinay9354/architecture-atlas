import type {FlowScenario} from './types';

const box = {look: 'client' as const};
const keys = (confirmed: boolean) => [{text: 'keys', committed: confirmed}];

export const tcpTlsConnection: FlowScenario = {
  title: 'Two round trips before the first request',
  objective: 'Say what each round trip of a new connection is for, and when the first byte of the page can arrive.',
  simplified:
    'TCP followed by TLS 1.3, with no lost packets. The times assume 40 ms in each direction and 50 ms of work on the server.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'client', name: 'Client', x: 150, y: 40},
    {id: 'server', name: 'Server', x: 150, y: 256},
  ],
  steps: [
    {
      title: '0 ms: may we talk?',
      text: 'The client sends a small packet called SYN, short for synchronize. It holds the number from which the client will count its bytes. No data yet.',
      nodes: {client: box, server: box},
      messages: [{from: 'client', to: 'server', label: 'SYN'}],
    },
    {
      title: '40 ms: yes, and here is my number',
      text: 'The server confirms the client’s number and sends its own, in one packet: SYN plus ACK, short for acknowledgment. It reserves some memory for the connection.',
      messages: [{from: 'server', to: 'client', label: 'SYN + ACK'}],
    },
    {
      title: '80 ms: connected, now make it private',
      text: 'The first round trip is over. The client confirms with an ACK, so TCP is ready. Right behind it goes the first TLS message: the client’s hello, with the server name it wants and its half of a key exchange.',
      messages: [{from: 'client', to: 'server', label: 'ACK + hello'}],
    },
    {
      title: '120 ms: the server proves its identity',
      text: 'The server combines both halves and has the secret keys. It sends its own half, its certificate, and a signature that proves the certificate is really its own. The certificate itself already travels encrypted.',
      nodes: {server: {log: keys(true)}},
      messages: [{from: 'server', to: 'client', label: 'hello + certificate'}],
    },
    {
      title: '160 ms: the first real question',
      text: 'The second round trip is over. The client checks the certificate and now has the same keys. It finishes the handshake and sends the encrypted request in the same go.',
      nodes: {client: {log: keys(true)}},
      messages: [{from: 'client', to: 'server', label: 'finished + GET'}],
    },
    {
      title: '250 ms: the answer leaves',
      text: 'The request arrived at 200 ms and the server worked for 50 ms. The first byte reaches the client at 290 ms. The next request on this connection skips both handshakes and needs only 130 ms.',
      messages: [{from: 'server', to: 'client', label: '200 OK + data'}],
    },
  ],
};
