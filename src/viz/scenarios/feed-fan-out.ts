import type {FlowScenario} from './types';

export const feedFanOut: FlowScenario = {
  title: 'One feed, two ways to fill it',
  objective: 'See why most posts are copied into feeds in advance, and why the posts of a star are not.',
  simplified:
    'Only the feed of one follower is drawn. A real system copies through a queue, with many workers, and keeps the posts on many machines.',
  width: 360,
  height: 290,
  nodes: [
    {id: 'ana', name: 'Ana', x: 56, y: 46},
    {id: 'star', name: 'Star', x: 56, y: 236},
    {id: 'posts', name: 'Posts', x: 180, y: 141},
    {id: 'feed', name: 'Feed', x: 304, y: 46},
    {id: 'ben', name: 'Ben', x: 304, y: 236},
  ],
  steps: [
    {
      title: 'Ana writes a post',
      text: 'Ana has 200 followers, and Ben is one of them. Her post is saved once, in the table of all posts. Ana sees at once that it worked. She does not wait for the next step.',
      nodes: {
        ana: {look: 'client', detail: '200 fans'},
        star: {look: 'client', detail: '3M fans'},
        posts: {look: 'server', detail: '1 post'},
        feed: {look: 'server', detail: 'empty'},
        ben: {look: 'client', detail: 'offline'},
      },
      messages: [{from: 'ana', to: 'posts', label: 'save'}],
    },
    {
      title: 'The post goes into 200 feeds',
      text: 'A worker looks up the followers of Ana and adds the number of the post to the feed of each one. That is 200 small writes. This is fan-out on write: the work is done before anyone asks.',
      nodes: {feed: {detail: '1 entry'}},
      messages: [{from: 'posts', to: 'feed', label: 'number'}],
    },
    {
      title: 'Ben opens the app',
      text: 'His feed is ready. One read brings the list, however many people Ben follows.',
      nodes: {ben: {detail: 'reading'}},
      messages: [{from: 'feed', to: 'ben', label: 'ready list'}],
    },
    {
      title: 'A star writes a post',
      text: 'The star has 3 million followers. Copying would mean 3 million writes for one post, and the last followers would get it minutes later. So the system saves the post and stops there. The feed of Ben does not change.',
      nodes: {posts: {detail: '2 posts'}, ben: {detail: 'offline'}},
      messages: [{from: 'star', to: 'posts', label: 'save'}],
    },
    {
      title: 'Ben opens the app again',
      text: 'Now there are two reads: his prepared feed, and the newest posts of the stars he follows. The server sorts both by time into one list. For the star, this is fan-out on read: the work is done when somebody asks.',
      nodes: {ben: {detail: 'reading'}},
      messages: [
        {from: 'feed', to: 'ben', label: 'by Ana'},
        {from: 'posts', to: 'ben', label: 'by Star'},
      ],
    },
  ],
};
