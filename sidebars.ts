import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  learn: [
    {
      type: 'category',
      label: 'Distributed systems',
      collapsible: false,
      items: ['distributed-systems/consensus-with-raft'],
    },
  ],
};

export default sidebars;
