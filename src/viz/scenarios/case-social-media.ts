import type {FlowScenario} from './types';

export const caseSocialMedia: FlowScenario = {
  title: 'One popular post, one expired copy',
  objective: 'Explain why the post store cannot recover by itself, and what one permit and an old copy change.',
  simplified:
    'One post, one cache server and one part of the post store. The real system has many of each, and other people are reading other posts at the same time.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'readers', name: 'Readers', x: 56, y: 46},
    {id: 'star', name: 'Star', x: 56, y: 236},
    {id: 'feed', name: 'Feed', x: 180, y: 141},
    {id: 'cache', name: 'Cache', x: 304, y: 46},
    {id: 'posts', name: 'Posts', x: 304, y: 236},
  ],
  steps: [
    {
      title: 'A star posts',
      text: 'The star has 8 million followers. The post is saved once and not copied into any feed. Feed servers will fetch it whenever a follower opens the app.',
      nodes: {
        readers: {look: 'client', detail: 'waiting'},
        star: {look: 'client', detail: '8M fans'},
        feed: {look: 'server', detail: 'ready'},
        cache: {look: 'server', detail: 'no copy'},
        posts: {look: 'server', detail: 'calm'},
      },
      messages: [{from: 'star', to: 'posts', label: 'save'}],
    },
    {
      title: 'The cache carries the crowd',
      text: 'The post is requested 10,000 times a second. The cache answers every time, so the post store has almost nothing to do. The copy may be used for 10 minutes.',
      nodes: {readers: {detail: '10,000/s'}, star: {detail: 'done'}, cache: {detail: 'fresh copy'}},
      messages: [
        {from: 'readers', to: 'feed', label: 'open feed'},
        {from: 'cache', to: 'feed', label: 'post'},
      ],
    },
    {
      title: 'The copy expires, and all ask at once',
      text: 'First the version without protection. The 10 minutes are over. Every request finds nothing in the cache and goes to the post store. This part of the store can rebuild 600 copies a second. It is asked for 10,000.',
      nodes: {cache: {detail: 'expired'}, posts: {detail: 'overrun'}},
      messages: [{from: 'feed', to: 'posts', label: '10,000/s'}],
    },
    {
      title: 'Nothing is finished in time',
      text: 'The store works a little on each request and completes none within 200 milliseconds. The feed servers give up and ask again. No answer means no new copy, so the cache stays empty. Other posts in this part fail too.',
      nodes: {feed: {detail: 'timeouts'}, readers: {detail: 'errors'}},
      messages: [{from: 'feed', to: 'posts', label: 'ask again'}],
    },
    {
      title: 'Again, with protection: one permit',
      text: 'Now the same second in the new design. The copy is past its 10 minutes, but the cache has kept it. The first feed server that asks gets a permit to rebuild it. Nobody else does.',
      nodes: {
        readers: {detail: '10,000/s'},
        feed: {detail: '1 permit'},
        cache: {detail: 'old copy'},
        posts: {detail: 'calm'},
      },
      messages: [{from: 'cache', to: 'feed', label: 'permit'}],
    },
    {
      title: 'Everybody else gets the old copy',
      text: 'The text is right, and the number of likes is a few minutes old. No reader waits and no reader notices. This is called serving a stale answer.',
      messages: [
        {from: 'cache', to: 'feed', label: 'old copy'},
        {from: 'feed', to: 'readers', label: 'full page'},
      ],
    },
    {
      title: 'One rebuild refreshes it for all',
      text: 'The holder of the permit asks the post store once and puts the new copy into the cache. If it crashes, the permit ends after 2 seconds and another server gets one.',
      nodes: {feed: {detail: 'rebuilding'}, cache: {detail: 'fresh copy'}},
      messages: [
        {from: 'feed', to: 'posts', label: '1 rebuild'},
        {from: 'feed', to: 'cache', label: 'new copy'},
      ],
    },
    {
      title: 'An old copy must not bring back a deleted post',
      text: 'Suppose the star deletes the post while an old copy is still in use. Each feed server keeps a short list of what was hidden in the last hour, and checks it before it answers. The list beats every copy.',
      nodes: {star: {detail: 'deletes'}, feed: {detail: 'hide list'}, posts: {detail: 'deleted'}},
      messages: [
        {from: 'star', to: 'posts', label: 'delete'},
        {from: 'posts', to: 'feed', label: 'hide it'},
      ],
    },
  ],
};
