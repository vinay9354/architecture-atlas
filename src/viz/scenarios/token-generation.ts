import type {FlowScenario} from './types';

const box = (detail?: string) => ({look: 'client' as const, detail});
const gpu = (detail: string) => ({look: 'server' as const, detail});

export const tokenGeneration: FlowScenario = {
  title: 'Two requests share one GPU',
  objective: 'Say when the first token appears, what the cache is for, and how a second request joins.',
  simplified:
    'Each word is one token. Real prompts have hundreds or thousands of tokens, and a pass can serve many more requests.',
  width: 360,
  height: 330,
  nodes: [
    {id: 'a', name: 'User A', x: 62, y: 46},
    {id: 'b', name: 'User B', x: 298, y: 46},
    {id: 'gpu', name: 'GPU', x: 180, y: 166},
    {id: 'cacheA', name: 'Cache A', x: 62, y: 286},
    {id: 'cacheB', name: 'Cache B', x: 298, y: 286},
  ],
  steps: [
    {
      title: 'A question arrives',
      text: 'User A asks: “What is the capital of France”. That is a prompt of six tokens. The model is already loaded in the memory of the GPU. The caches are empty.',
      nodes: {a: box(), b: box(), gpu: gpu('waiting'), cacheA: box('empty'), cacheB: box('empty')},
      messages: [{from: 'a', to: 'gpu', label: '6 tokens'}],
    },
    {
      title: 'Prefill: the whole prompt at once',
      text: 'In its first pass, the GPU works on all six tokens at the same time. For each token it keeps the intermediate results in a cache, because every later token will need them.',
      nodes: {gpu: gpu('pass 1'), cacheA: box('6 tokens')},
      messages: [{from: 'gpu', to: 'cacheA', label: 'store 6'}],
    },
    {
      title: 'The first token appears',
      text: 'The same pass also gives the first token of the answer: “It”. User A sees it at once. The wait until now is the time to first token. A longer prompt makes it longer.',
      messages: [{from: 'gpu', to: 'a', label: 'It'}],
    },
    {
      title: 'Decode: one token for each pass',
      text: 'The next pass works on one new token only, “It”. It reads the six stored results and adds a seventh. The outcome is “is”. Without the cache, the GPU would have to work through the whole text again.',
      nodes: {gpu: gpu('pass 2'), cacheA: box('7 tokens')},
      messages: [
        {from: 'cacheA', to: 'gpu', label: 'read 6'},
        {from: 'gpu', to: 'a', label: 'is'},
      ],
    },
    {
      title: 'A second request arrives',
      text: 'User B writes: “Say hello in Spanish”, four tokens. The answer for A is not finished. B does not have to wait for its end, only for the start of the next pass.',
      messages: [{from: 'b', to: 'gpu', label: '4 tokens'}],
    },
    {
      title: 'One pass serves both',
      text: 'Pass 3 handles the newest token of A and the whole prompt of B together. A gets “Paris”, and B gets a first token, “Hola”. Each request has its own cache, and both must fit into the memory.',
      nodes: {gpu: gpu('pass 3'), cacheA: box('8 tokens'), cacheB: box('4 tokens')},
      messages: [
        {from: 'gpu', to: 'a', label: 'Paris'},
        {from: 'gpu', to: 'b', label: 'Hola'},
      ],
    },
    {
      title: 'A leaves, B goes on',
      text: 'In pass 4 the model gives a special end token for A. The cache of A is released at once, so the next request in the queue can take the place. B gets “!” and ends one pass later.',
      nodes: {gpu: gpu('pass 4'), cacheA: box('free'), cacheB: box('5 tokens')},
      messages: [
        {from: 'gpu', to: 'a', label: 'end'},
        {from: 'gpu', to: 'b', label: '!'},
      ],
    },
  ],
};
